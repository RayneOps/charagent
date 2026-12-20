import uuid
from typing import Dict, List

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from deps import require_admin
from models import BusinessProfile, KnowledgeDocument
from services.ai_provider import get_ai_service

router = APIRouter(prefix="/api/ai", tags=["AI"])


class TrainRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: List[Dict[str, str]] = Field(default_factory=list, max_length=32)


class TestQuestionRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)


@router.post("/{org_id}/train")
async def train_ai(
    org_id: uuid.UUID, req: TrainRequest, membership=Depends(require_admin)
):
    service = get_ai_service()
    reply = await service.run_training_assistant(req.history, req.message)
    return {"reply": reply, "provider": service.provider, "model": service.model}


@router.post("/{org_id}/test-response")
async def test_response(
    org_id: uuid.UUID,
    req: TestQuestionRequest,
    membership=Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Preview a reply. Nothing is stored or sent."""
    profile = (
        db.query(BusinessProfile)
        .filter(BusinessProfile.organization_id == org_id)
        .first()
    )
    from routers.knowledge_router import retrieve

    docs = retrieve(db, org_id, req.question)
    from services.usage import reserve, finish
    from services.ai_provider import AIProviderError

    ticket = reserve(db, org_id, str(uuid.uuid4()), "preview")
    try:
        service = get_ai_service()
        classification = await service.classify_message(req.question)
        result = await service.generate_response(
            profile, docs, req.question, classification
        )
    except AIProviderError:
        finish(db, ticket, False)
        db.commit()
        raise
    finish(db, ticket, True)
    db.commit()
    return {
        **result,
        "sources": [
            {"id": str(d.id), "version": d.version, "title": d.title} for d in docs
        ],
    }
