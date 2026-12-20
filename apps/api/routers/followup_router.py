import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from deps import require_agent, require_reader
from models import FollowUpJob
from schemas import FollowUpCreate

router = APIRouter(prefix="/api/followups", tags=["Follow-ups"])


@router.post("/{org_id}")
def create_followup(
    org_id: uuid.UUID,
    fu_in: FollowUpCreate,
    membership=Depends(require_agent),
    db: Session = Depends(get_db),
):
    """Records a follow-up. NOTE: no worker task executes follow-ups yet."""
    job = FollowUpJob(
        organization_id=org_id,
        customer_identifier=fu_in.customer_identifier,
        channel=fu_in.channel,
        purpose=fu_in.purpose,
        scheduled_for=fu_in.scheduled_for,
        status="PENDING",
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"id": str(job.id), "status": "scheduled", "executor": "not_implemented"}


@router.get("/{org_id}")
def list_followups(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    jobs = (
        db.query(FollowUpJob)
        .filter(FollowUpJob.organization_id == org_id)
        .order_by(FollowUpJob.scheduled_for)
        .all()
    )
    return [
        {
            "id": str(j.id),
            "customer": "Hidden"
            if membership.role.value == "VIEWER"
            else j.customer_identifier,
            "channel": j.channel,
            "purpose": "" if membership.role.value == "VIEWER" else j.purpose,
            "scheduled_for": j.scheduled_for,
            "status": j.status,
        }
        for j in jobs
    ]
