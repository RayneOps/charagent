import secrets
import uuid
from datetime import datetime, timedelta
from typing import Literal

from fastapi import Request, APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from auth import digest, get_current_user, get_password_hash
from config import settings
from database import get_db
from deps import require_admin
from models import Link, LoginSession, Organization, OrganizationMember, User, UserRole

router = APIRouter(prefix="/api")
Staff = Literal["ADMIN", "AGENT", "VIEWER"]


class Address(BaseModel):
    email: EmailStr


class Invitation(Address):
    role: Staff


class Redemption(BaseModel):
    token: str = Field(min_length=30, max_length=128)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class RoleChange(BaseModel):
    role: Staff


def deliver(email, subject, url):
    if not settings.MAIL_ENABLED:
        raise HTTPException(503, "Mail is unavailable")
    try:
        if settings.is_production:
            import httpx

            result = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                timeout=8,
                headers={"api-key": settings.BREVO_API_KEY},
                json={
                    "sender": {"email": settings.MAIL_FROM},
                    "to": [{"email": email}],
                    "subject": subject,
                    "textContent": url,
                },
            )
            result.raise_for_status()
        else:
            import smtplib
            from email.message import EmailMessage

            message = EmailMessage()
            message["Subject"] = subject
            message["From"] = "charagent@example.test"
            message["To"] = email
            message.set_content(url)
            with smtplib.SMTP(settings.MAIL_CATCHER_HOST, 1025, timeout=5) as smtp:
                smtp.send_message(message)
    except Exception:
        raise HTTPException(503, "Mail delivery unavailable") from None


def send_link(db, email, purpose, **options):
    token = secrets.token_urlsafe(36)
    db.query(Link).filter_by(
        email=email, purpose=purpose, org=options.get("org")
    ).delete()
    db.add(
        Link(
            digest=digest(token),
            purpose=purpose,
            email=email,
            expires=datetime.utcnow() + timedelta(minutes=30),
            **options,
        )
    )
    db.flush()
    deliver(
        email,
        "CharAgent " + purpose,
        settings.PUBLIC_APP_URL + "/account#" + purpose + "/" + token,
    )
    db.commit()


@router.post("/auth/recover")
def recover(data: Address, db: Session = Depends(get_db)):
    if not settings.MAIL_ENABLED:
        raise HTTPException(503, "Mail is unavailable")
    user = db.query(User).filter_by(email=data.email.lower(), is_active=True).first()
    if user:
        send_link(db, user.email, "reset" if user.is_verified else "verify")
    return {"requested": True}


def consume(db, token, purpose):
    link = (
        db.query(Link)
        .filter_by(digest=digest(token), purpose=purpose)
        .with_for_update()
        .first()
    )
    if not link or link.expires <= datetime.utcnow():
        raise HTTPException(400, "Link invalid or expired")
    db.delete(link)
    return link


@router.post("/auth/redeem/{purpose}")
def redeem(
    purpose: Literal["verify", "reset"], data: Redemption, db: Session = Depends(get_db)
):
    link = consume(db, data.token, purpose)
    user = (
        db.query(User)
        .filter_by(email=link.email, is_active=True)
        .with_for_update()
        .first()
    )
    if not user:
        raise HTTPException(400)
    if purpose == "reset":
        if not data.password:
            raise HTTPException(422, "Enter a new password")
        user.hashed_password = get_password_hash(data.password)
        db.query(LoginSession).filter_by(user_id=user.id).delete()
    else:
        user.is_verified = True
    db.commit()
    return {"completed": True}


def lock_org(db, org):
    db.query(Organization).filter_by(id=org).with_for_update().one()
    return db.query(OrganizationMember).filter_by(organization_id=org)


def allowed(member, role):
    if (
        not member
        or role == "OWNER"
        or (
            member.role != UserRole.OWNER
            and (member.role != UserRole.ADMIN or role == "ADMIN")
        )
    ):
        raise HTTPException(403, "Owner permission required")


@router.get("/team/{org_id}")
def team(
    org_id: uuid.UUID, member=Depends(require_admin), db: Session = Depends(get_db)
):
    return [
        {"id": x.user_id, "email": x.user.email, "role": x.role}
        for x in db.query(OrganizationMember).filter_by(organization_id=org_id)
    ]


@router.post("/team/{org_id}")
def invite(
    org_id: uuid.UUID,
    data: Invitation,
    member=Depends(require_admin),
    db: Session = Depends(get_db),
):
    allowed(member, data.role)
    if lock_org(db, org_id).count() >= settings.BUSINESS_SEAT_LIMIT:
        raise HTTPException(409, "All seats occupied")
    send_link(
        db,
        data.email.lower(),
        "invite",
        org=org_id,
        issuer=member.user_id,
        role=data.role,
    )
    return {"invited": True}


@router.post("/auth/join")
def join(
    data: Redemption, user=Depends(get_current_user), db: Session = Depends(get_db)
):
    link = consume(db, data.token, "invite")
    if link.email != user.email:
        raise HTTPException(403, "Sign in as the invited user")
    members = lock_org(db, link.org)
    allowed(members.filter_by(user_id=link.issuer).first(), link.role)
    if (
        members.count() >= settings.BUSINESS_SEAT_LIMIT
        or members.filter_by(user_id=user.id).first()
    ):
        raise HTTPException(409, "Already a member or no free seat")
    db.add(
        OrganizationMember(
            user_id=user.id, organization_id=link.org, role=UserRole(link.role)
        )
    )
    db.commit()
    return {"joined": True}


@router.put("/team/{org_id}/{user_id}")
@router.delete("/team/{org_id}/{user_id}")
def change(
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    request: Request,
    data: RoleChange | None = None,
    member=Depends(require_admin),
    db: Session = Depends(get_db),
):
    members = lock_org(db, org_id)
    target = members.filter_by(user_id=user_id).first()
    if not target:
        raise HTTPException(404)
    allowed(member, target.role.value)
    if request.method == "DELETE":
        db.delete(target)
    else:
        if not data:
            raise HTTPException(422)
        allowed(member, data.role)
        target.role = UserRole(data.role)
    db.query(Link).filter_by(org=org_id, issuer=user_id).delete()
    db.commit()
    return {"updated": True}
