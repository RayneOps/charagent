import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from deps import require_admin, require_reader
from models import (
    BusinessProfile,
    Organization,
    OrganizationMember,
    Subscription,
    User,
    UserRole,
)
from schemas import BusinessProfileUpdate, OrganizationCreate, OrganizationResponse

router = APIRouter(prefix="/api/workspaces", tags=["Workspaces"])

PROFILE_FIELDS = (
    "business_name",
    "industry",
    "description",
    "country",
    "timezone",
    "operating_hours",
    "ai_tone",
    "autonomy_level",
)


@router.post("", response_model=OrganizationResponse)
def create_workspace(
    org_in: OrganizationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if db.query(Organization).filter(Organization.slug == org_in.slug).first():
        raise HTTPException(status_code=400, detail="Organization slug already taken")
    org = Organization(name=org_in.name, slug=org_in.slug)
    db.add(org)
    db.flush()
    db.add(
        OrganizationMember(
            user_id=current_user.id, organization_id=org.id, role=UserRole.OWNER
        )
    )
    db.add(
        BusinessProfile(
            organization_id=org.id, business_name=org_in.name, timezone="Africa/Lagos"
        )
    )
    db.add(
        Subscription(
            organization_id=org.id,
            plan_name="business",
            status="evaluation",
            monthly_reply_limit=1500,
            replies_used=0,
        )
    )
    db.commit()
    db.refresh(org)
    return org


@router.get("", response_model=list[OrganizationResponse])
def list_workspaces(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    memberships = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.user_id == current_user.id)
        .all()
    )
    return [m.organization for m in memberships]


@router.get("/{org_id}/profile")
def get_business_profile(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    profile = (
        db.query(BusinessProfile)
        .filter(BusinessProfile.organization_id == org_id)
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Business profile not found")
    return {f: getattr(profile, f) for f in PROFILE_FIELDS} | {
        "role": membership.role.value
    }


@router.put("/{org_id}/profile")
def update_business_profile(
    org_id: uuid.UUID,
    profile_in: BusinessProfileUpdate,
    membership=Depends(require_admin),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(BusinessProfile)
        .filter(BusinessProfile.organization_id == org_id)
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Business profile not found")
    from routers.knowledge_router import invalidate

    invalidate(db, org_id)
    for key, value in profile_in.model_dump(exclude_unset=True).items():
        setattr(profile, key, value)
    db.commit()
    return {"status": "success", "message": "Business profile updated"}
