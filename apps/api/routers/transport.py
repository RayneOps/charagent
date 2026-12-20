"""Official Cloud API transport for staff-reviewed text. No campaigns or template fallback."""

from datetime import datetime, timedelta
from typing import Literal
import json
import uuid

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from deps import require_agent, require_owner
from models import (
    Channel,
    ChannelType,
    Conversation,
    ConversationStatus,
    Deal,
    DealEvent,
    Message,
    OrganizationMember,
    Receipt,
    Subscription,
    User,
    UserRole,
)
from routers.providers import unseal, seal, free_form_allowed, delivery_status

router = APIRouter(prefix="/api")
transport = None


def graph(token, method, path, **options):
    if settings.META_GRAPH_VERSION != "v25.0":
        raise ValueError("Unsupported Graph version")
    with httpx.Client(
        base_url="https://graph.facebook.com/v25.0/", timeout=10, transport=transport
    ) as client:
        return client.request(
            method, path, headers={"Authorization": "Bearer " + token}, **options
        )


@router.post("/whatsapp/{org_id}/bootstrap")
def bootstrap(
    org_id: uuid.UUID, member=Depends(require_owner), db: Session = Depends(get_db)
):
    # The operator must explicitly select one development workspace on the server.
    if (
        settings.is_production
        or not settings.WHATSAPP_ENABLED
        or str(org_id) != settings.META_TEST_ORG_ID
    ):
        raise HTTPException(403)
    token, account, phone = (
        settings.META_TEST_ACCESS_TOKEN,
        settings.META_TEST_WABA_ID,
        settings.META_TEST_PHONE_NUMBER_ID,
    )
    if not token or not phone.isdigit() or not account.isdigit():
        raise HTTPException(503)
    if (
        db.query(Channel)
        .filter((Channel.org == org_id) | (Channel.phone == phone))
        .first()
    ):
        raise HTTPException(409)
    try:
        phones = (
            graph(token, "GET", account + "/phone_numbers")
            .raise_for_status()
            .json()["data"]
        )
        if not any(item["id"] == phone for item in phones):
            raise HTTPException(403)
        if (
            graph(token, "POST", account + "/subscribed_apps")
            .raise_for_status()
            .json()["success"]
            is not True
        ):
            raise HTTPException(502)
        linked = (
            graph(token, "GET", account + "/subscribed_apps")
            .raise_for_status()
            .json()["data"]
        )
        if not any(
            item["whatsapp_business_api_data"]["id"] == settings.META_APP_ID
            for item in linked
        ):
            raise HTTPException(409)
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        raise HTTPException(
            502, "Check test account ownership and subscription"
        ) from None
    db.add(
        Channel(
            org=org_id,
            account=account,
            phone=phone,
            token=seal(token.encode(), str(org_id)),
            active=True,
        )
    )
    db.commit()
    return {"connected": True}


@router.delete("/whatsapp/{org_id}")
def disconnect(
    org_id: uuid.UUID, member=Depends(require_owner), db: Session = Depends(get_db)
):
    channel = db.query(Channel).filter_by(org=org_id).with_for_update().first()
    if channel:
        channel.active = False
        channel.token = ""
        db.commit()
    return {"connected": False}


def ingest(db, receipt):
    payload = json.loads(unseal(receipt.payload, receipt.key))
    if payload.get("object") != "whatsapp_business_account":
        return
    complete = True
    for entry in payload["entry"]:
        for change in entry["changes"]:
            value = change["value"]
            phone = value.get("metadata", {}).get("phone_number_id")
            channel = (
                db.query(Channel)
                .filter_by(account=entry["id"], phone=phone, active=True)
                .with_for_update()
                .first()
            )
            if not channel or change["field"] != "messages":
                complete = False
                continue
            for event in value.get("messages", []):
                if db.query(Message).filter_by(provider_id=event["id"]).first():
                    continue
                contact = event["from"]
                if not contact.isdigit():
                    raise ValueError()
                stamp = datetime.utcfromtimestamp(int(event["timestamp"]))
                if stamp > datetime.utcnow() + timedelta(minutes=1):
                    raise ValueError()
                conv = (
                    db.query(Conversation)
                    .filter_by(
                        organization_id=channel.org,
                        phone_id=phone,
                        channel=ChannelType.WHATSAPP,
                        customer_identifier=contact,
                    )
                    .with_for_update()
                    .first()
                )
                if not conv:
                    conv = Conversation(
                        organization_id=channel.org,
                        phone_id=phone,
                        channel=ChannelType.WHATSAPP,
                        customer_identifier=contact,
                    )
                    db.add(conv)
                    db.flush()
                text = (
                    event["text"]["body"]
                    if event["type"] == "text"
                    else "[" + event["type"] + "] Human review required"
                )
                conv.version += 1
                conv.last_inbound = max(conv.last_inbound or stamp, stamp)
                conv.updated_at = datetime.utcnow()
                conv.status = ConversationStatus.HUMAN_HANDLING
                conv.details = {**(conv.details or {}), "unread": True, "paused": True}
                if text.strip().casefold() in (
                    "stop",
                    "unsubscribe",
                    "opt out",
                    "do not contact me",
                ):
                    conv.opted_out = True
                db.query(Message).filter(
                    Message.conversation_id == conv.id,
                    Message.delivery_status.in_(["queued", "pending_approval"]),
                ).update({"delivery_status": "stale"})
                db.add(
                    Message(
                        conversation_id=conv.id,
                        provider_id=event["id"],
                        content=text,
                        sender_type="customer",
                        created_at=stamp,
                        delivery_status="received",
                    )
                )
                for deal in (
                    db.query(Deal)
                    .filter(
                        Deal.org == channel.org,
                        Deal.state["contact"].as_string() == contact,
                    )
                    .with_for_update()
                ):
                    if deal.state["stage"] not in ("Won", "Lost"):
                        deal.state = {
                            **deal.state,
                            "reminder": None,
                            "waiting": True,
                            "paused": True,
                        }
                        deal.version += 1
                        db.add(
                            DealEvent(
                                deal=deal.id,
                                version=deal.version,
                                actor=uuid.UUID(deal.state["owner"]),
                                action={
                                    "source": "whatsapp",
                                    "action": "inbound",
                                    "message": event["id"],
                                },
                            )
                        )
                db.flush()
            for event in value.get("statuses", []):
                msg = (
                    db.query(Message)
                    .join(Conversation)
                    .filter(
                        Conversation.organization_id == channel.org,
                        Conversation.phone_id == phone,
                        Message.provider_id == event["id"],
                        Message.sender_type == "human",
                    )
                    .with_for_update()
                    .first()
                )
                if not msg:
                    complete = False
                    continue
                evidence = dict(msg.evidence or {})
                if event["status"] in ("sent", "delivered", "read", "failed"):
                    evidence.setdefault(event["status"], int(event["timestamp"]))
                    msg.evidence = evidence
                    msg.delivery_status = delivery_status(evidence)
    receipt.status = "processed" if complete else "quarantine"


class StaffAction(BaseModel):
    version: int
    action: Literal["manual", "pause", "resume", "read", "note", "assign", "tags"]
    text: str = Field(default="", max_length=4000)


@router.post("/inbox/{org_id}/conversations/{cid}/action")
def staff(
    org_id: uuid.UUID,
    cid: uuid.UUID,
    data: StaffAction,
    member=Depends(require_agent),
    db: Session = Depends(get_db),
):
    conv = (
        db.query(Conversation)
        .filter_by(id=cid, organization_id=org_id)
        .with_for_update()
        .first()
    )
    if not conv:
        raise HTTPException(404)
    if data.version != conv.version:
        raise HTTPException(409, "Reload this thread before acting")
    details = dict(conv.details or {})
    text = data.text.strip()
    if not text and data.action in ("manual", "note", "assign"):
        raise HTTPException(422)
    if data.action == "manual":
        if (
            not conv.phone_id
            or not settings.OUTBOUND_ENABLED
            or not free_form_allowed(
                conv.last_inbound, datetime.utcnow(), True, conv.opted_out
            )
        ):
            raise HTTPException(
                409,
                "No eligible open WhatsApp service window. Use an internal reminder.",
            )
        db.add(
            Message(
                conversation_id=cid,
                sender_type="human",
                content=text,
                decided_by_id=member.user_id,
                intent=f"{cid}-{conv.version + 1}",
                delivery_status="queued",
                evidence={"version": conv.version + 1},
            )
        )
        details["paused"] = True
    elif data.action == "note":
        details["notes"] = [*details.get("notes", []), text]
    elif data.action == "assign":
        try:
            assignee = uuid.UUID(text)
        except ValueError:
            raise HTTPException(422)
        if (
            not db.query(OrganizationMember)
            .filter_by(organization_id=org_id, user_id=assignee)
            .filter(OrganizationMember.role != UserRole.VIEWER)
            .first()
        ):
            raise HTTPException(404)
        details["assignee"] = str(assignee)
    elif data.action == "tags":
        details["tags"] = [s.strip()[:32] for s in text.split(",") if s.strip()][:10]
    elif data.action == "read":
        details["unread"] = False
    else:
        details["paused"] = data.action == "pause"
    if data.action not in ("note", "tags", "read"):
        conv.version += 1
        db.query(Message).filter_by(
            conversation_id=cid, delivery_status="pending_approval"
        ).update({"delivery_status": "stale"})
        conv.status = (
            ConversationStatus.HUMAN_HANDLING
            if details.get("paused")
            else ConversationStatus.OPEN
        )
    conv.details = details
    db.commit()
    return {"version": conv.version}


def dispatch(db, mid):
    msg = (
        db.query(Message)
        .filter_by(id=mid, delivery_status="queued", sender_type="human")
        .with_for_update(skip_locked=True)
        .first()
    )
    if not msg or not msg.intent:
        return
    msg.delivery_status = "dispatching"
    msg.decided_at = datetime.utcnow()
    db.commit()  # A crash beyond this point must never replay automatically.
    msg = db.get(Message, mid)
    org = msg.conversation.organization_id
    link = db.query(Channel).filter_by(org=org, active=True).with_for_update().first()
    conv = (
        db.query(Conversation)
        .filter_by(id=msg.conversation_id, organization_id=org)
        .populate_existing()
        .with_for_update()
        .one()
    )
    sub = (
        db.query(Subscription).filter_by(organization_id=org).with_for_update().first()
    )
    actor = (
        db.query(OrganizationMember)
        .join(User)
        .filter(
            OrganizationMember.organization_id == org,
            User.id == msg.decided_by_id,
            User.is_active.is_(True),
            OrganizationMember.role != UserRole.VIEWER,
        )
        .with_for_update()
        .first()
    )
    now = datetime.utcnow()
    if not (
        actor
        and link
        and link.phone == conv.phone_id
        and settings.WHATSAPP_ENABLED
        and settings.OUTBOUND_ENABLED
        and sub
        and sub.status == "active"
        and sub.current_period_end
        and sub.current_period_end > now
        and msg.evidence["version"] == conv.version
        and free_form_allowed(conv.last_inbound, now, True, conv.opted_out)
    ):
        msg.delivery_status = "blocked"
    else:
        try:
            token = unseal(link.token, str(org)).decode()
            result = graph(
                token,
                "POST",
                link.phone + "/messages",
                json={
                    "messaging_product": "whatsapp",
                    "to": conv.customer_identifier,
                    "type": "text",
                    "text": {"body": msg.content},
                },
            )
            if result.status_code in (400, 401, 403, 404):
                msg.delivery_status = "failed"
                if result.status_code in (401, 403):
                    link.active = False
            elif result.is_success:
                msg.provider_id = result.json()["messages"][0]["id"]
                msg.delivery_status = "accepted" if msg.provider_id else "unknown"
            else:
                msg.delivery_status = "unknown"
        except Exception:
            msg.delivery_status = "unknown"
    db.commit()
