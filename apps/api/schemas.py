import uuid
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from models import ChannelType


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=120)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class OrganizationCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=2, max_length=60, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class OrganizationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    created_at: datetime


class BusinessProfileUpdate(BaseModel):
    business_name: str = Field(min_length=1, max_length=120)
    industry: Optional[str] = None
    description: Optional[str] = None
    country: Optional[str] = None
    timezone: Optional[str] = None
    operating_hours: Optional[str] = None
    ai_tone: Optional[str] = Field(default="professional", max_length=40)
    autonomy_level: Optional[Literal["approval_required", "auto"]] = "approval_required"


class KnowledgeDocumentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=50_000)
    file_type: Optional[str] = "text"


class MessageSend(BaseModel):
    """A simulated inbound customer message (no live channel is connected)."""
    content: str = Field(min_length=1, max_length=4000)
    channel: ChannelType
    customer_identifier: str = Field(min_length=1, max_length=200)
    customer_name: Optional[str] = None


class ApprovalDecision(BaseModel):
    edited_content: Optional[str] = Field(default=None, min_length=1, max_length=4000)


class FollowUpCreate(BaseModel):
    customer_identifier: str = Field(min_length=1, max_length=200)
    channel: ChannelType
    purpose: str = Field(min_length=1, max_length=2000)
    scheduled_for: datetime
