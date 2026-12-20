"""Outbound delivery gateway (WhatsApp / email).

There is NO live sender in this codebase. Every reply that would be delivered to a
customer passes through `dispatch`, which:
  * refuses anything that has not been approved (or auto-approved by policy),
  * in OUTBOUND_MODE=disabled (default) records that delivery was blocked,
  * in OUTBOUND_MODE=mock records a simulated send in the local log only.
Any other mode is rejected at startup (see Settings.startup_errors).
"""
import logging

from config import settings

log = logging.getLogger("rayneops.outbound")

DELIVERY_BLOCKED = "blocked_outbound_disabled"
DELIVERY_MOCK_SENT = "mock_sent"
DELIVERY_PENDING_APPROVAL = "pending_approval"
DELIVERY_REJECTED = "rejected"
DELIVERY_NOT_APPLICABLE = "not_applicable"


class OutboundNotAllowed(Exception):
    pass


def dispatch(message, conversation) -> str:
    if message.sender_type not in ("ai", "human"):
        raise OutboundNotAllowed("Only AI or human replies can be dispatched")
    if not message.is_approved:
        raise OutboundNotAllowed("Message has not been approved; refusing to dispatch")

    channel = getattr(conversation.channel, "value", conversation.channel)
    target = f"{channel}:{conversation.customer_identifier}"
    mode = settings.OUTBOUND_MODE
    if mode == "disabled":
        log.info("Outbound disabled: NOT sending message %s to %s", message.id, target)
        return DELIVERY_BLOCKED
    if mode == "mock":
        log.info("MOCK outbound: simulated send of message %s to %s (no network call)", message.id, target)
        return DELIVERY_MOCK_SENT
    raise OutboundNotAllowed(f"OUTBOUND_MODE={mode!r} is not supported")
