from fastapi import Response, APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import (
    issue,
    current_session,
    get_current_user,
    get_password_hash,
    verify_password,
)
from database import get_db
from models import User
from schemas import Token, UserCreate, UserLogin

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register")
def register(user_in: UserCreate, response: Response, db: Session = Depends(get_db)):
    from config import settings

    if settings.is_production:
        raise HTTPException(503, "Public registration closed during pilot preparation")
    email = user_in.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    from routers.identity import send_link

    user = User(
        email=email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        is_verified=not settings.MAIL_ENABLED,
    )
    db.add(user)
    if settings.MAIL_ENABLED:
        send_link(db, email, "verify")
        return {"verification": True}
    db.commit()
    db.refresh(user)
    return issue(user, response, db)


@router.post("/login")
def login(form_data: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.email.lower()).first()
    if (
        not user
        or not user.is_active
        or not user.is_verified
        or not verify_password(form_data.password, user.hashed_password)
    ):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    return issue(user, response, db)


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name,
    }


@router.post("/logout")
def logout(
    response: Response, session=Depends(current_session), db: Session = Depends(get_db)
):
    db.delete(session)
    db.commit()
    response.delete_cookie("ca_session", path="/")
    return {"authenticated": False}
