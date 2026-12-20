import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from deps import require_owner, require_reader
from models import Subscription
from services.entitlements import access
from datetime import datetime

router = APIRouter(prefix="/api/billing", tags=["Billing"])

PLAN_LIMITS = {"starter": 500, "growth": 2500, "scale": 10000}


class UpgradeRequest(BaseModel):
    plan_name: str


@router.get("/{org_id}")
def get_billing(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    sub = db.query(Subscription).filter(Subscription.organization_id == org_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return {
        "plan_name": sub.plan_name,
        "status": sub.status,
        "monthly_reply_limit": sub.monthly_reply_limit,
        "replies_used": sub.replies_used,
        "payments": "closed",
        "paid_through": sub.current_period_end,
        "access": access(sub, datetime.utcnow()),
    }


@router.post("/{org_id}/upgrade")
def upgrade_plan(
    org_id: uuid.UUID,
    req: UpgradeRequest,
    membership=Depends(require_owner),
    db: Session = Depends(get_db),
):
    """Development-only plan switch. Paystack checkout is not implemented, so no payment is taken.
    Disabled in production so plans cannot be self-upgraded for free."""
    if settings.is_production:
        raise HTTPException(
            status_code=501,
            detail="Paid upgrades require Paystack checkout, which is not implemented",
        )
    if req.plan_name not in PLAN_LIMITS:
        raise HTTPException(
            status_code=422, detail=f"Unknown plan. Choose one of {list(PLAN_LIMITS)}"
        )
    sub = db.query(Subscription).filter(Subscription.organization_id == org_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    sub.plan_name = req.plan_name
    sub.monthly_reply_limit = PLAN_LIMITS[req.plan_name]
    db.commit()
    return {
        "status": "success",
        "plan_name": sub.plan_name,
        "payment": "not_collected_dev_mode",
    }
