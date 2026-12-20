"""Tenant-isolation dependencies.

Every route under /api/<area>/{org_id}/... must depend on `org_member` (or one of the
role-gated variants). Non-members get 404 so workspace IDs cannot be probed.
"""
import uuid

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import OrganizationMember, User, UserRole

READ_ROLES = (UserRole.OWNER, UserRole.ADMIN, UserRole.AGENT, UserRole.VIEWER)
AGENT_ROLES = (UserRole.OWNER, UserRole.ADMIN, UserRole.AGENT)
ADMIN_ROLES = (UserRole.OWNER, UserRole.ADMIN)
OWNER_ROLES = (UserRole.OWNER,)


def org_member(org_id: uuid.UUID, current_user: User = Depends(get_current_user),
               db: Session = Depends(get_db)) -> OrganizationMember:
    membership = db.query(OrganizationMember).filter(
        OrganizationMember.organization_id == org_id,
        OrganizationMember.user_id == current_user.id,
    ).first()
    if membership is None:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return membership


def _require(roles):
    def checker(membership: OrganizationMember = Depends(org_member)) -> OrganizationMember:
        if membership.role not in roles:
            raise HTTPException(status_code=403, detail="Your role does not allow this action")
        return membership
    return checker


require_reader = _require(READ_ROLES)
require_agent = _require(AGENT_ROLES)
require_admin = _require(ADMIN_ROLES)
require_owner = _require(OWNER_ROLES)
