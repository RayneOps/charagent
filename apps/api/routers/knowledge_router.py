import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from deps import require_admin, require_reader
from models import KnowledgeDocument
from schemas import KnowledgeDocumentCreate

router = APIRouter(prefix="/api/knowledge", tags=["Knowledge"])


@router.post("/{org_id}")
def add_knowledge(org_id: uuid.UUID, doc_in: KnowledgeDocumentCreate,
                  membership=Depends(require_admin), db: Session = Depends(get_db)):
    doc = KnowledgeDocument(organization_id=org_id, title=doc_in.title, content=doc_in.content,
                            file_type=doc_in.file_type or "text")
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return {"id": str(doc.id), "title": doc.title, "status": "created"}


@router.get("/{org_id}")
def list_knowledge(org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)):
    docs = db.query(KnowledgeDocument).filter(KnowledgeDocument.organization_id == org_id) \
        .order_by(KnowledgeDocument.created_at.desc()).all()
    return [{"id": str(d.id), "title": d.title, "content": d.content, "file_type": d.file_type,
             "created_at": d.created_at} for d in docs]
