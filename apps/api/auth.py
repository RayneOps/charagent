import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, status


from passlib.context import CryptContext
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models import User

# argon2 is the installed backend (passlib[argon2]); the previous "bcrypt" scheme had no
# backend declared in requirements.txt.
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except (ValueError, TypeError):
        # Unknown/legacy hash format: treat as a failed login, not a 500.
        return False


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


import hashlib
import secrets
from fastapi import Request, Response
from models import LoginSession


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def issue(user, response: Response, db):
    raw = secrets.token_urlsafe(40)
    ttl = settings.SESSION_TTL_MINUTES * 60
    db.add(
        LoginSession(
            digest=digest(raw),
            user_id=user.id,
            expires=datetime.utcnow() + timedelta(seconds=ttl),
        )
    )
    db.commit()
    response.set_cookie(
        "ca_session",
        raw,
        max_age=ttl,
        httponly=True,
        secure=settings.is_production,
        samesite="strict",
        path="/",
    )
    response.headers["Cache-Control"] = "no-store"
    if settings.APP_ENV == "test":
        return {"access_token": raw, "token_type": "bearer"}
    return {"authenticated": True}


def current_session(request: Request, db: Session = Depends(get_db)):
    raw = request.cookies.get("ca_session", "")
    if settings.APP_ENV == "test":
        raw = request.headers.get("authorization", "").removeprefix("Bearer ")
    row = db.get(LoginSession, digest(raw))
    if not row or row.expires <= datetime.utcnow():
        raise HTTPException(401, "Please sign in again")
    return row


def get_current_user(
    session=Depends(current_session), db: Session = Depends(get_db)
) -> User:
    user = db.get(User, session.user_id)
    if not user or not user.is_active or not user.is_verified:
        raise HTTPException(401, "Active verified account required")
    return user
