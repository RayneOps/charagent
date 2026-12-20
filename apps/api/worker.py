from celery import Celery
from config import settings

celery_app = Celery("worker", broker=settings.REDIS_URL, backend=settings.REDIS_URL)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
)


from datetime import datetime, timedelta, timezone
from database import SessionLocal
from models import (
    Deal,
    DealEvent,
    LoginSession,
    Link,
    OrganizationMember,
    Receipt,
    User,
    UserRole,
)
import uuid

celery_app.conf.beat_schedule = {
    "internal-reminders": {"task": "charagent.reminders", "schedule": 60.0},
    "purge-expired": {"task": "charagent.expire", "schedule": 3600.0},
}


def tick(db, now):
    import copy

    # Only new deal reminders qualify. Historical follow_up_jobs stay untouched.
    rows = (
        db.query(Deal)
        .filter(
            Deal.state["reminder"].as_string() <= now.isoformat(),
            Deal.state["alerted"].as_string().is_(None),
        )
        .with_for_update(skip_locked=True)
        .all()
    )
    for row in rows:
        state = copy.deepcopy(row.state)
        if (
            not state.get("reminder")
            or state.get("alerted")
            or state["stage"] in ("Lost", "Won")
        ):
            continue
        actor = uuid.UUID(state["owner"])
        membership = (
            db.query(OrganizationMember)
            .join(User)
            .filter(
                OrganizationMember.organization_id == row.org,
                OrganizationMember.user_id == actor,
                User.is_active.is_(True),
                OrganizationMember.role != UserRole.VIEWER,
            )
            .first()
        )
        if not membership:
            continue
        state["alerted"] = now.isoformat()
        state["waiting"] = True
        row.state = state
        row.version += 1
        db.add(
            DealEvent(
                deal=row.id,
                version=row.version,
                actor=actor,
                action={"action": "internal_due", "source": "scheduler"},
            )
        )
    db.commit()


@celery_app.task(name="charagent.reminders", ignore_result=True)
def reminders():
    with SessionLocal() as db:
        tick(db, datetime.now(timezone.utc))


@celery_app.task(name="charagent.expire", ignore_result=True)
def expire():
    with SessionLocal() as db:
        now = datetime.utcnow()
        for cls in (LoginSession, Link):
            db.query(cls).filter(cls.expires <= now).delete()
        db.query(Receipt).filter(Receipt.received < now - timedelta(days=7)).update(
            {"payload": ""}
        )
        db.commit()


celery_app.conf.beat_schedule["cloud-intake"] = {
    "task": "charagent.cloud",
    "schedule": 10.0,
}


@celery_app.task(name="charagent.cloud", ignore_result=True)
def process_cloud():
    from routers.transport import ingest, dispatch
    from models import Message

    if not settings.WHATSAPP_ENABLED:
        return
    with SessionLocal() as db:
        for _ in range(50):
            receipt = (
                db.query(Receipt)
                .filter_by(source="whatsapp", status="pending")
                .order_by(Receipt.received)
                .with_for_update(skip_locked=True)
                .first()
            )
            if not receipt:
                break
            try:
                with db.begin_nested():
                    ingest(db, receipt)
                    if receipt.status == "pending":
                        receipt.status = "quarantine"
            except Exception:
                receipt.status = "quarantine"
            db.commit()
        db.query(Message).filter(
            Message.delivery_status == "dispatching",
            Message.decided_at < datetime.utcnow() - timedelta(minutes=2),
        ).update({"delivery_status": "unknown"})
        db.commit()
        for (mid,) in (
            db.query(Message.id)
            .filter(Message.intent.isnot(None), Message.delivery_status == "queued")
            .limit(25)
            .all()
        ):
            dispatch(db, mid)
            db.rollback()


celery_app.conf.beat_schedule["billing-events"] = {
    "task": "charagent.billing",
    "schedule": 120.0,
}


@celery_app.task(name="charagent.billing", ignore_result=True)
def process_billing():
    if settings.is_production or not settings.BILLING_ENABLED:
        return
    import asyncio
    from routers.providers import reconcile

    with SessionLocal() as db:
        for _ in range(20):
            item = (
                db.query(Receipt)
                .filter_by(source="paystack", status="pending")
                .order_by(Receipt.received)
                .with_for_update(skip_locked=True)
                .first()
            )
            if not item:
                break
            try:
                with db.begin_nested():
                    asyncio.run(reconcile(db, item))
            except Exception:
                item.status = "quarantine"
            db.commit()
