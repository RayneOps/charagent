import uuid
from datetime import datetime
from sqlalchemy import (
    JSON,
    Column,
    String,
    DateTime,
    ForeignKey,
    Text,
    Integer,
    Boolean,
    Float,
    Enum as SQLEnum,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from database import Base
import enum


class UserRole(str, enum.Enum):
    OWNER = "OWNER"
    ADMIN = "ADMIN"
    AGENT = "AGENT"
    VIEWER = "VIEWER"


class ConversationStatus(str, enum.Enum):
    OPEN = "OPEN"
    AI_HANDLING = "AI_HANDLING"
    AWAITING_APPROVAL = "AWAITING_APPROVAL"
    HUMAN_HANDLING = "HUMAN_HANDLING"
    RESOLVED = "RESOLVED"


class ChannelType(str, enum.Enum):
    WHATSAPP = "WHATSAPP"
    EMAIL = "EMAIL"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    memberships = relationship("OrganizationMember", back_populates="user")


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    members = relationship(
        "OrganizationMember",
        back_populates="organization",
        cascade="all, delete-orphan",
    )
    business_profile = relationship(
        "BusinessProfile",
        back_populates="organization",
        uselist=True,
        cascade="all, delete-orphan",
    )
    knowledge_documents = relationship(
        "KnowledgeDocument", back_populates="organization", cascade="all, delete-orphan"
    )
    conversations = relationship(
        "Conversation", back_populates="organization", cascade="all, delete-orphan"
    )
    follow_ups = relationship(
        "FollowUpJob", back_populates="organization", cascade="all, delete-orphan"
    )
    subscription = relationship(
        "Subscription",
        back_populates="organization",
        uselist=False,
        cascade="all, delete-orphan",
    )


class OrganizationMember(Base):
    __tablename__ = "organization_members"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False
    )
    role = Column(SQLEnum(UserRole), default=UserRole.AGENT, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="memberships")
    organization = relationship("Organization", back_populates="members")


class BusinessProfile(Base):
    __tablename__ = "business_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), unique=True, nullable=False
    )
    business_name = Column(String, nullable=False)
    industry = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    country = Column(String, nullable=True)
    timezone = Column(String, nullable=True)
    operating_hours = Column(String, nullable=True)
    ai_tone = Column(String, default="professional", nullable=False)
    autonomy_level = Column(
        String, default="approval_required", nullable=False
    )  # auto, approval_required
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    organization = relationship("Organization", back_populates="business_profile")


class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"
    published = Column(Boolean, nullable=False, default=True, server_default="false")
    version = Column(Integer, nullable=False, default=1, server_default="1")
    author = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    changed = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False
    )
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    file_type = Column(String, default="text", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="knowledge_documents")


class Conversation(Base):
    __tablename__ = "conversations"
    phone_id = Column(String(40))
    details = Column(JSON)
    version = Column(Integer, nullable=False, server_default="1", default=1)
    last_inbound = Column(DateTime)
    opted_out = Column(Boolean, nullable=False, server_default="false", default=False)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False
    )
    customer_identifier = Column(String, nullable=False)  # phone number or email
    customer_name = Column(String, nullable=True)
    channel = Column(SQLEnum(ChannelType), nullable=False)
    status = Column(
        SQLEnum(ConversationStatus), default=ConversationStatus.OPEN, nullable=False
    )
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    organization = relationship("Organization", back_populates="conversations")
    messages = relationship(
        "Message", back_populates="conversation", cascade="all, delete-orphan"
    )


class Message(Base):
    __tablename__ = "messages"
    provider_id = Column(String, unique=True)
    intent = Column(String, unique=True)
    evidence = Column(JSON)
    sources = Column(JSON)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(
        UUID(as_uuid=True), ForeignKey("conversations.id"), nullable=False
    )
    sender_type = Column(String, nullable=False)  # customer, ai, human
    content = Column(Text, nullable=False)
    ai_classification = Column(String, nullable=True)
    requires_approval = Column(Boolean, default=False)
    is_approved = Column(Boolean, default=True)
    # Provenance of AI replies: which provider/model actually produced the text.
    ai_provider = Column(String, nullable=True)
    ai_model = Column(String, nullable=True)
    # pending_approval | blocked_outbound_disabled | mock_sent | rejected | not_applicable
    delivery_status = Column(
        String,
        default="not_applicable",
        server_default="not_applicable",
        nullable=False,
    )
    decided_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    decided_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class FollowUpJob(Base):
    __tablename__ = "follow_up_jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False
    )
    customer_identifier = Column(String, nullable=False)
    channel = Column(SQLEnum(ChannelType), nullable=False)
    purpose = Column(Text, nullable=False)
    scheduled_for = Column(DateTime, nullable=False)
    status = Column(
        String, default="PENDING", nullable=False
    )  # PENDING, COMPLETED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="follow_ups")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(
        UUID(as_uuid=True), ForeignKey("organizations.id"), unique=True, nullable=False
    )
    plan_name = Column(String, default="starter", nullable=False)
    status = Column(
        String, default="active", nullable=False
    )  # active, past_due, cancelled
    monthly_reply_limit = Column(Integer, default=500, nullable=False)
    replies_used = Column(Integer, default=0, nullable=False)
    current_period_end = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="subscription")


from sqlalchemy import Uuid


class LoginSession(Base):
    __tablename__ = "sessions"
    digest = Column(String(64), primary_key=True)
    user_id = Column(Uuid(), ForeignKey("users.id"), nullable=False)
    expires = Column(DateTime, nullable=False)


class Deal(Base):
    __tablename__ = "deals"
    id = Column(Uuid(), primary_key=True, default=uuid.uuid4)
    org = Column(Uuid(), ForeignKey("organizations.id"), nullable=False, index=True)
    version = Column(Integer, nullable=False)
    state = Column(JSON, nullable=False)


class DealEvent(Base):
    __tablename__ = "deal_events"
    deal = Column(Uuid(), ForeignKey("deals.id"), primary_key=True)
    version = Column(Integer, primary_key=True)
    actor = Column(Uuid(), ForeignKey("users.id"), nullable=False)
    created = Column(DateTime, nullable=False, default=datetime.utcnow)
    action = Column(JSON, nullable=False)


class Receipt(Base):
    __tablename__ = "receipts"
    key = Column(String(64), primary_key=True)
    source = Column(String(24), nullable=False)
    payload = Column(Text, nullable=False)
    status = Column(String(24), nullable=False, default="quarantine", index=True)
    received = Column(DateTime, nullable=False, default=datetime.utcnow)


class Channel(Base):
    __tablename__ = "channels"
    org = Column(Uuid(), ForeignKey("organizations.id"), primary_key=True)
    phone = Column(String(40), nullable=False, unique=True)
    account = Column(String(40), nullable=False)
    token = Column(Text, nullable=False)
    active = Column(Boolean, nullable=False, default=False)


class Checkout(Base):
    __tablename__ = "checkouts"
    reference = Column(String(64), primary_key=True)
    org = Column(Uuid(), ForeignKey("organizations.id"), nullable=False, index=True)
    email = Column(String, nullable=False)
    plan = Column(String, nullable=False)
    status = Column(String, nullable=False, default="pending")
    created = Column(DateTime, nullable=False, default=datetime.utcnow)


class Link(Base):
    __tablename__ = "account_links"
    digest = Column(String(64), primary_key=True)
    purpose = Column(String(16), nullable=False)
    email = Column(String, nullable=False, index=True)
    org = Column(Uuid(), ForeignKey("organizations.id"))
    issuer = Column(Uuid(), ForeignKey("users.id"))
    role = Column(String(16))
    expires = Column(DateTime, nullable=False)


class Usage(Base):
    __tablename__ = "usage_entries"
    org = Column(Uuid(), ForeignKey("organizations.id"), primary_key=True)
    period = Column(String(48), primary_key=True)
    request = Column(String(80), primary_key=True)
    kind = Column(String(16), nullable=False)
    state = Column(String(16), nullable=False)
    created = Column(DateTime, nullable=False, default=datetime.utcnow)
