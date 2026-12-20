import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from deps import require_agent, require_reader
from models import (
    BusinessProfile,
    Conversation,
    ConversationStatus,
    KnowledgeDocument,
    Message,
    Subscription,
)
from schemas import ApprovalDecision, MessageSend
from services import outbound
from services.ai_provider import AIProviderError, get_ai_service

router = APIRouter(prefix="/api/inbox", tags=["Inbox"])


def _message_out(m: Message) -> dict:
    return {
        "id": str(m.id),
        "conversation_id": str(m.conversation_id),
        "sender_type": m.sender_type,
        "proposal": m.evidence if m.sender_type == "ai" else None,
        "sources": m.sources,
        "content": m.content,
        "ai_classification": m.ai_classification,
        "requires_approval": m.requires_approval,
        "is_approved": m.is_approved,
        "ai_provider": m.ai_provider,
        "ai_model": m.ai_model,
        "delivery_status": m.delivery_status,
        "decided_at": m.decided_at,
        "created_at": m.created_at,
    }


def _get_conversation(
    db: Session, org_id: uuid.UUID, conv_id: uuid.UUID
) -> Conversation:
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conv_id, Conversation.organization_id == org_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


def _get_pending_ai_message(
    db: Session, org_id: uuid.UUID, msg_id: uuid.UUID
) -> tuple[Message, Conversation]:
    row = (
        db.query(Message, Conversation)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .filter(Message.id == msg_id, Conversation.organization_id == org_id)
        .with_for_update()
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Message not found")
    msg, conv = row
    if (
        msg.sender_type != "ai"
        or msg.delivery_status != outbound.DELIVERY_PENDING_APPROVAL
    ):
        raise HTTPException(
            status_code=409,
            detail=f"Message is not awaiting approval (status: {msg.delivery_status})",
        )
    return msg, conv


def _refresh_conversation_status(db: Session, conv: Conversation) -> None:
    pending = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.delivery_status == outbound.DELIVERY_PENDING_APPROVAL,
        )
        .count()
    )
    conv.status = (
        ConversationStatus.AWAITING_APPROVAL
        if pending
        else ConversationStatus.AI_HANDLING
    )


@router.get("/{org_id}/conversations")
def list_conversations(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    convs = (
        db.query(Conversation)
        .filter(Conversation.organization_id == org_id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    result = []
    for c in convs:
        last_msg = (
            db.query(Message)
            .filter(Message.conversation_id == c.id)
            .order_by(Message.created_at.desc())
            .first()
        )
        masked = membership.role.value == "VIEWER"
        result.append(
            {
                "id": str(c.id),
                "customer_identifier": "Hidden" if masked else c.customer_identifier,
                "customer_name": None if masked else c.customer_name,
                "version": c.version,
                "live": bool(c.phone_id),
                "details": {} if masked else c.details or {},
                "channel": c.channel,
                "status": c.status,
                "last_message": last_msg.content if last_msg and not masked else "",
                "updated_at": c.updated_at,
            }
        )
    return result


@router.get("/{org_id}/conversations/{conv_id}/messages")
def list_messages(
    org_id: uuid.UUID,
    conv_id: uuid.UUID,
    membership=Depends(require_reader),
    db: Session = Depends(get_db),
):
    conv = _get_conversation(db, org_id, conv_id)
    msgs = (
        db.query(Message)
        .filter(Message.conversation_id == conv.id)
        .order_by(Message.created_at)
        .all()
    )
    return [
        _message_out(m)
        | (
            {"content": "Hidden", "proposal": None, "sources": None}
            if membership.role.value == "VIEWER"
            else {}
        )
        for m in msgs
    ]


@router.get("/{org_id}/approvals")
def list_pending_approvals(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    if membership.role.value == "VIEWER":
        return []
    rows = (
        db.query(Message, Conversation)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .filter(
            Conversation.organization_id == org_id,
            Message.delivery_status == outbound.DELIVERY_PENDING_APPROVAL,
        )
        .order_by(Message.created_at)
        .all()
    )
    return [
        _message_out(m)
        | {"customer_identifier": c.customer_identifier, "channel": c.channel}
        for m, c in rows
    ]


@router.post("/{org_id}/messages")
async def simulate_inbound_message(
    org_id: uuid.UUID,
    msg_in: MessageSend,
    membership=Depends(require_agent),
    db: Session = Depends(get_db),
):
    """Simulate an inbound customer message (no live WhatsApp/email channel is connected),
    then draft an AI reply. Replies that need approval are queued; others go through the
    outbound gateway, which never contacts a real customer in this build."""
    from config import settings

    if settings.is_production:
        raise HTTPException(403, "Simulation disabled in production")
    sub = db.query(Subscription).filter(Subscription.organization_id == org_id).first()
    if sub and sub.replies_used >= sub.monthly_reply_limit:
        raise HTTPException(
            status_code=402, detail="Monthly AI reply limit reached for this plan"
        )

    conv = (
        db.query(Conversation)
        .filter(
            Conversation.organization_id == org_id,
            Conversation.customer_identifier == msg_in.customer_identifier,
            Conversation.phone_id.is_(None),
            Conversation.channel == msg_in.channel,
        )
        .first()
    )
    if not conv:
        conv = Conversation(
            organization_id=org_id,
            customer_identifier=msg_in.customer_identifier,
            customer_name=msg_in.customer_name,
            channel=msg_in.channel,
            status=ConversationStatus.AI_HANDLING,
        )
        db.add(conv)
        db.flush()

    db.query(Message).filter_by(
        conversation_id=conv.id, delivery_status="pending_approval"
    ).update({"delivery_status": "stale"})
    conv.version += 1
    inbound = Message(
        conversation_id=conv.id, sender_type="customer", content=msg_in.content
    )
    db.add(inbound)
    conv.updated_at = datetime.utcnow()
    db.commit()

    from services.usage import reserve, finish

    ticket = reserve(db, org_id, str(inbound.id))
    expected_version = conv.version
    profile = (
        db.query(BusinessProfile)
        .filter(BusinessProfile.organization_id == org_id)
        .first()
    )
    from routers.knowledge_router import retrieve

    docs = retrieve(db, org_id, msg_in.content)
    try:
        service = get_ai_service()
        classification = await service.classify_message(msg_in.content)
        ai_res = await service.generate_response(
            profile, docs, msg_in.content, classification
        )
    except AIProviderError:
        finish(db, ticket, False)
        # Customer message is kept; no AI reply is stored and nothing falls back to mock.
        conv.status = ConversationStatus.HUMAN_HANDLING
        db.commit()
        raise

    current = (
        db.query(Conversation)
        .filter_by(id=conv.id)
        .populate_existing()
        .with_for_update()
        .one()
    )
    before = [(d.id, d.version) for d in docs]
    after = [
        (d.id, d.version) for d in retrieve(db, org_id, msg_in.content) if d.published
    ]
    if current.version != expected_version or before != after:
        finish(db, ticket, False)
        db.commit()
        raise HTTPException(409, "Newer message or knowledge received")
    finish(db, ticket, True)
    needs_approval = settings.APP_ENV != "test" or bool(ai_res["requires_approval"])
    ai_msg = Message(
        conversation_id=conv.id,
        sender_type="ai",
        content=ai_res["reply"],
        ai_classification=ai_res["classification"],
        requires_approval=needs_approval,
        is_approved=not needs_approval,
        ai_provider=ai_res["provider"],
        ai_model=ai_res["model"],
        delivery_status=outbound.DELIVERY_PENDING_APPROVAL,
    )
    ai_msg.evidence = ai_res.get("proposal")
    ai_msg.sources = [
        {"id": str(d.id), "version": d.version, "title": d.title} for d in docs
    ]
    db.add(ai_msg)
    db.flush()
    if not needs_approval:
        ai_msg.delivery_status = outbound.dispatch(ai_msg, conv)
    _refresh_conversation_status(db, conv)
    db.commit()

    return {
        "status": "success",
        "conversation_id": str(conv.id),
        "message_id": str(ai_msg.id),
        "ai_reply": ai_msg.content,
        "classification": ai_msg.ai_classification,
        "requires_approval": needs_approval,
        "delivery_status": ai_msg.delivery_status,
        "provider": ai_msg.ai_provider,
        "model": ai_msg.ai_model,
    }


@router.post("/{org_id}/messages/{msg_id}/approve")
def approve_message(
    org_id: uuid.UUID,
    msg_id: uuid.UUID,
    decision: ApprovalDecision | None = None,
    membership=Depends(require_agent),
    db: Session = Depends(get_db),
):
    msg, conv = _get_pending_ai_message(db, org_id, msg_id)
    if decision and decision.edited_content:
        msg.content = decision.edited_content
    msg.is_approved = True
    msg.decided_by_id = membership.user_id
    msg.decided_at = datetime.utcnow()
    msg.delivery_status = outbound.dispatch(msg, conv)
    _refresh_conversation_status(db, conv)
    db.commit()
    return _message_out(msg)


@router.post("/{org_id}/messages/{msg_id}/reject")
def reject_message(
    org_id: uuid.UUID,
    msg_id: uuid.UUID,
    membership=Depends(require_agent),
    db: Session = Depends(get_db),
):
    msg, conv = _get_pending_ai_message(db, org_id, msg_id)
    msg.is_approved = False
    msg.decided_by_id = membership.user_id
    msg.decided_at = datetime.utcnow()
    msg.delivery_status = outbound.DELIVERY_REJECTED
    _refresh_conversation_status(db, conv)
    if conv.status != ConversationStatus.AWAITING_APPROVAL:
        conv.status = ConversationStatus.HUMAN_HANDLING
    db.commit()
    return _message_out(msg)


@router.get("/{org_id}/response-time")
def response_time(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    """Median seconds to first verified sent event for each live thread."""
    from statistics import median

    samples = []
    unanswered = 0
    for conv in db.query(Conversation).filter(
        Conversation.organization_id == org_id, Conversation.phone_id.isnot(None)
    ):
        inbound = (
            db.query(Message)
            .filter_by(conversation_id=conv.id, sender_type="customer")
            .order_by(Message.created_at)
            .first()
        )
        if not inbound:
            continue
        stamps = [
            m.evidence["sent"]
            for m in db.query(Message).filter_by(
                conversation_id=conv.id, sender_type="human"
            )
            if m.evidence and m.evidence.get("sent") and m.provider_id
        ]
        if stamps and datetime.utcfromtimestamp(min(stamps)) >= inbound.created_at:
            samples.append(
                (
                    datetime.utcfromtimestamp(min(stamps)) - inbound.created_at
                ).total_seconds()
            )
        else:
            unanswered += 1
    return {
        "median_seconds": median(samples) if samples else None,
        "answered": len(samples),
        "unanswered": unanswered,
    }
