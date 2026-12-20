"""Signed, durable intake. No automatic grants, routing or sends from a callback."""

import base64
import hashlib
import hmac
import json
import secrets
import uuid
from datetime import timedelta
from urllib.parse import urlparse

import httpx
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from deps import require_owner
from models import Receipt, Checkout

router = APIRouter(prefix="/api")
transport = None


def seal(value: bytes, context: str):
    key = base64.b64decode(settings.CHANNEL_ENCRYPTION_KEY, validate=True)
    nonce = secrets.token_bytes(12)
    ciphertext = AESGCM(key).encrypt(nonce, value, context.encode())
    return settings.CHANNEL_KEY_ID + "." + base64.b64encode(nonce + ciphertext).decode()


def unseal(blob, context):
    kid, encoded = blob.split(".", 1)
    keys = json.loads(settings.CHANNEL_PREVIOUS_KEYS_JSON or "{}")
    keys[settings.CHANNEL_KEY_ID] = settings.CHANNEL_ENCRYPTION_KEY
    data = base64.b64decode(encoded, validate=True)
    return AESGCM(base64.b64decode(keys[kid], validate=True)).decrypt(
        data[:12], data[12:], context.encode()
    )


def free_form_allowed(latest, now, consent, opted_out):
    return bool(
        consent
        and not opted_out
        and latest
        and timedelta(0) <= now - latest < timedelta(hours=24)
    )


def delivery_status(events):
    # Late or duplicate sent events must never undo a read receipt.
    for event in ("read", "delivered", "failed", "sent", "accepted", "queued"):
        if event in events:
            return event
    return "unknown"


@router.get("/webhooks/whatsapp")
def challenge(request: Request):
    q = request.query_params
    if not (
        settings.WHATSAPP_ENABLED
        and settings.META_WEBHOOK_VERIFY_TOKEN
        and q.get("hub.mode") == "subscribe"
        and q.get("hub.challenge")
        and hmac.compare_digest(
            q.get("hub.verify_token", "").encode(),
            settings.META_WEBHOOK_VERIFY_TOKEN.encode(),
        )
    ):
        raise HTTPException(403)
    return Response(q["hub.challenge"], media_type="text/plain")


@router.post("/webhooks/{source}")
async def receive(source: str, request: Request, db: Session = Depends(get_db)):
    if source == "whatsapp" and settings.WHATSAPP_ENABLED:
        secret, algorithm, header, prefix = (
            settings.META_APP_SECRET,
            "sha256",
            "x-hub-signature-256",
            "sha256=",
        )
    elif source == "paystack" and settings.BILLING_ENABLED:
        secret, algorithm, header, prefix = (
            settings.PAYSTACK_SECRET_KEY,
            "sha512",
            "x-paystack-signature",
            "",
        )
    else:
        raise HTTPException(404)
    if not secret or not settings.CHANNEL_ENCRYPTION_KEY:
        raise HTTPException(503)
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > 2_000_000:
            raise HTTPException(413)
    signature = prefix + hmac.new(secret.encode(), raw, algorithm).hexdigest()
    if not hmac.compare_digest(
        signature.encode(), request.headers.get(header, "").encode()
    ):
        raise HTTPException(403)
    try:
        body = json.loads(raw)
        if not isinstance(body, dict):
            raise ValueError()
    except ValueError:
        raise HTTPException(400)
    key = hashlib.sha256(source.encode() + raw).hexdigest()
    if not db.get(Receipt, key):
        db.add(
            Receipt(
                key=key,
                source=source,
                payload=seal(bytes(raw), key),
                status="pending" if not settings.is_production else "quarantine",
            )
        )
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            if not db.get(Receipt, key):
                raise
    return {"received": True}


async def paystack(method, path, payload=None):
    if not settings.BILLING_ENABLED or not settings.PAYSTACK_SECRET_KEY:
        raise HTTPException(503, "Checkout unavailable")
    try:
        async with httpx.AsyncClient(
            base_url="https://api.paystack.co", timeout=10, transport=transport
        ) as client:
            response = await client.request(
                method,
                path,
                headers={"Authorization": "Bearer " + settings.PAYSTACK_SECRET_KEY},
                json=payload,
            )
            response.raise_for_status()
            body = response.json()
            if body["status"] is True and isinstance(body["data"], dict):
                return body["data"]
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        pass
    raise HTTPException(
        502, "Payment status unavailable. Reconcile this reference before retrying."
    )


@router.post("/billing/{org_id}/checkout")
async def checkout(
    org_id: uuid.UUID, member=Depends(require_owner), db: Session = Depends(get_db)
):
    if (
        settings.is_production
        or not settings.BILLING_ENABLED
        or not member.user.is_verified
    ):
        raise HTTPException(503, "Paid launch is closed")
    row = Checkout(
        reference="CA-" + uuid.uuid4().hex,
        org=org_id,
        email=member.user.email,
        plan=settings.PAYSTACK_PLAN_CODE_BUSINESS,
    )
    db.add(row)
    db.commit()
    data = await paystack(
        "POST",
        "/transaction/initialize",
        dict(
            email=row.email,
            reference=row.reference,
            currency="NGN",
            amount=2500000,
            plan=row.plan,
            metadata={"workspace": str(org_id)},
        ),
    )
    url = data.get("authorization_url", "")
    if (
        data.get("reference") != row.reference
        or not isinstance(url, str)
        or urlparse(url).netloc != "checkout.paystack.com"
        or not url.startswith("https://")
    ):
        raise HTTPException(502, "Invalid checkout response")
    return {"reference": row.reference, "url": url}


@router.post("/billing/{org_id}/verify/{reference}")
async def verify(
    org_id: uuid.UUID,
    reference: str,
    member=Depends(require_owner),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Checkout)
        .filter_by(org=org_id, reference=reference)
        .with_for_update()
        .first()
    )
    if not row:
        raise HTTPException(404)
    if settings.is_production:
        raise HTTPException(503, "Commercial activation is closed")
    if row.status != "verified":
        data = await paystack("GET", "/transaction/verify/" + row.reference)
        validate_charge(row, data)
        apply_charge(db, row, data)
        db.commit()
    return {"status": row.status, "reference": reference, "mode": "test"}


def validate_charge(row, data):
    customer = data.get("customer")
    meta = data.get("metadata")
    plan = data.get("plan")
    if isinstance(plan, dict):
        plan = plan.get("plan_code")
    if not (
        data.get("status") == "success"
        and data.get("currency") == "NGN"
        and data.get("amount") == 2500000
        and data.get("reference") == row.reference
        and plan == row.plan == settings.PAYSTACK_PLAN_CODE_BUSINESS
        and data.get("domain") == ("live" if settings.is_production else "test")
        and isinstance(customer, dict)
        and customer.get("email") == row.email
        and isinstance(meta, dict)
        and meta.get("workspace") == str(row.org)
    ):
        raise HTTPException(409, "Transaction details did not match")


def apply_charge(db, row, data):
    import calendar
    from datetime import datetime, timezone
    from services.usage import locked

    if row.status == "verified":
        return
    sub = locked(db, row.org)
    if sub.plan_name != "business" or settings.is_production:
        raise HTTPException(409, "Plan migration requires operator review")
    try:
        paid = datetime.fromisoformat(data["paid_at"].replace("Z", "+00:00"))
        if not paid.tzinfo:
            raise ValueError()
        paid = paid.astimezone(timezone.utc).replace(tzinfo=None)
    except (ValueError, TypeError, KeyError, AttributeError):
        raise HTTPException(409, "Verified payment timestamp required")
    if paid > datetime.utcnow() + timedelta(minutes=1):
        raise HTTPException(409, "Future payment timestamp")
    year, month = paid.year + int(paid.month == 12), paid.month % 12 + 1
    end = paid.replace(
        year=year, month=month, day=min(paid.day, calendar.monthrange(year, month)[1])
    )
    if sub.current_period_end and paid < sub.current_period_end - timedelta(hours=12):
        raise HTTPException(409, "Overlapping periods require review")
    row.status = "verified"
    sub.current_period_end = end
    sub.status = "active"
    sub.replies_used = 0


async def reconcile(db, receipt):
    from services.usage import locked
    import re

    # Staging only. A receipt can never grant production access.
    if settings.is_production or not settings.BILLING_ENABLED:
        return
    body = json.loads(unseal(receipt.payload, receipt.key))
    event = body["event"]
    details = body["data"]
    if event == "charge.success":
        reference = details["reference"]
        if not re.fullmatch(r"[a-zA-Z0-9.=-]{1,64}", reference):
            raise ValueError()
        row = (
            db.query(Checkout).filter_by(reference=reference).with_for_update().first()
        )
        if row and row.status == "verified":
            receipt.status = "processed"
            return
        data = await paystack("GET", "/transaction/verify/" + reference)
        if not row:
            org = uuid.UUID(data["metadata"]["workspace"])
            email = data["customer"]["email"]
            previous = (
                db.query(Checkout)
                .filter_by(
                    org=org,
                    status="verified",
                    email=email,
                    plan=settings.PAYSTACK_PLAN_CODE_BUSINESS,
                )
                .first()
            )
            if not previous or data.get("channel") != "card":
                raise ValueError()
            row = Checkout(
                org=org, email=email, plan=previous.plan, reference=reference
            )
            db.add(row)
        validate_charge(row, data)
        apply_charge(db, row, data)
    elif event in (
        "invoice.payment_failed",
        "subscription.not_renew",
        "subscription.disable",
    ):
        # Require a known verified reference and matching workspace. Unknown subscriptions are quarantined.
        meta = details["metadata"]
        org = uuid.UUID(meta["workspace"])
        if (
            not db.query(Checkout)
            .filter_by(
                org=org,
                status="verified",
                reference=meta["paid_reference"],
                email=details["customer"]["email"],
                plan=settings.PAYSTACK_PLAN_CODE_BUSINESS,
            )
            .first()
        ):
            raise ValueError()
        sub = locked(db, org)
        if (
            not sub.current_period_end
            or sub.current_period_end.isoformat() != meta["period_end"]
        ):
            raise ValueError()
        if event != "invoice.payment_failed":
            sub.status = "cancelling"
        elif sub.status != "cancelling":
            sub.status = "past_due"
    else:
        raise ValueError()
    receipt.status = "processed"


@router.get("/billing/{org_id}/history")
def history(
    org_id: uuid.UUID, member=Depends(require_owner), db: Session = Depends(get_db)
):
    return [
        {"reference": row.reference, "created": row.created, "status": row.status}
        for row in db.query(Checkout)
        .filter_by(org=org_id)
        .order_by(Checkout.created.desc())
        .limit(100)
    ]
