from datetime import datetime, timedelta
from fastapi import HTTPException
from models import Usage, Subscription


def locked(db, org):
    row = (
        db.query(Subscription)
        .filter_by(organization_id=org)
        .populate_existing()
        .with_for_update()
        .first()
    )
    if not row:
        raise HTTPException(409, "Subscription unavailable")
    return row


def period(sub):
    return (
        sub.current_period_end.isoformat()
        if sub.current_period_end
        else "legacy-or-evaluation"
    )


def reserve(db, org, key, kind="draft"):
    sub = locked(db, org)
    from services.entitlements import access

    if sub.current_period_end and access(sub, datetime.utcnow()) == "expired":
        raise HTTPException(
            402, "Paid period expired. Manual records remain available."
        )
    window = period(sub)
    entries = db.query(Usage).filter_by(org=org, period=window, kind=kind)
    entries.filter(
        Usage.state == "reserved",
        Usage.created < datetime.utcnow() - timedelta(minutes=10),
    ).update({"state": "released"})
    existing = entries.filter_by(request=key).first()
    if existing and existing.state != "released":
        raise HTTPException(409, "Generation already reserved or counted")
    reserved = entries.filter_by(state="reserved").count()
    used, cap = (
        (sub.replies_used, sub.monthly_reply_limit)
        if kind == "draft"
        else (entries.filter_by(state="counted").count(), 50)
    )
    if used + reserved >= cap:
        raise HTTPException(402, "Draft or preview allowance reached")
    if existing:
        existing.created = datetime.utcnow()
        existing.state = "reserved"
    else:
        db.add(Usage(org=org, period=window, request=key, kind=kind, state="reserved"))
    db.commit()
    return (org, window, key)


def finish(db, ticket, success):
    org, window, key = ticket
    sub = locked(db, org)
    entry = (
        db.query(Usage)
        .filter_by(org=org, period=window, request=key)
        .populate_existing()
        .with_for_update()
        .one()
    )
    if entry.state != "reserved" or period(sub) != window:
        raise HTTPException(409, "Generation expired. Review the conversation again.")
    entry.state = "counted" if success else "released"
    if success and entry.kind == "draft":
        sub.replies_used += 1
