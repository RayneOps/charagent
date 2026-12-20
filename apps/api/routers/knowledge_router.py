import uuid

from fastapi import HTTPException, APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from deps import require_admin, require_reader
from models import KnowledgeDocument, Message, Conversation
from pydantic import BaseModel, Field
from schemas import KnowledgeDocumentCreate

router = APIRouter(prefix="/api/knowledge", tags=["Knowledge"])


@router.post("/{org_id}")
def add_knowledge(
    org_id: uuid.UUID,
    doc_in: KnowledgeDocumentCreate,
    membership=Depends(require_admin),
    db: Session = Depends(get_db),
):
    doc = KnowledgeDocument(
        organization_id=org_id,
        title=doc_in.title,
        content=doc_in.content,
        file_type=doc_in.file_type or "text",
    )
    doc.author = membership.user_id
    invalidate(db, org_id)
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return {"id": str(doc.id), "title": doc.title, "status": "created"}


@router.get("/{org_id}")
def list_knowledge(
    org_id: uuid.UUID, membership=Depends(require_reader), db: Session = Depends(get_db)
):
    docs = (
        db.query(KnowledgeDocument)
        .filter(KnowledgeDocument.organization_id == org_id)
        .order_by(KnowledgeDocument.created_at.desc())
        .all()
    )
    return [
        {
            "id": str(d.id),
            "title": d.title,
            "content": d.content,
            "file_type": d.file_type,
            "published": d.published,
            "version": d.version,
            "author": d.author,
            "changed": d.changed,
            "created_at": d.created_at,
        }
        for d in docs
    ]


def invalidate(db, org):
    ids = db.query(Conversation.id).filter_by(organization_id=org)
    db.query(Message).filter(
        Message.conversation_id.in_(ids), Message.delivery_status == "pending_approval"
    ).update({"delivery_status": "stale"}, synchronize_session=False)


class Revision(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=50000)
    published: bool
    version: int


@router.put("/{org_id}/{doc_id}")
def replace(
    org_id: uuid.UUID,
    doc_id: uuid.UUID,
    data: Revision,
    membership=Depends(require_admin),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(KnowledgeDocument)
        .filter_by(id=doc_id, organization_id=org_id)
        .with_for_update()
        .first()
    )
    if not doc:
        raise HTTPException(404)
    if doc.version != data.version:
        raise HTTPException(409, "Reload the latest version")
    doc.title, doc.content, doc.published = data.title, data.content, data.published
    doc.author = membership.user_id
    doc.version += 1
    invalidate(db, org_id)
    db.commit()
    return {"version": doc.version}


@router.delete("/{org_id}/{doc_id}")
def remove(
    org_id: uuid.UUID,
    doc_id: uuid.UUID,
    version: int,
    membership=Depends(require_admin),
    db: Session = Depends(get_db),
):
    if (
        not db.query(KnowledgeDocument)
        .filter_by(id=doc_id, organization_id=org_id, version=version)
        .delete()
    ):
        raise HTTPException(409, "Document missing or changed")
    invalidate(db, org_id)
    db.commit()
    return {"deleted": True}


def retrieve(db, org, question):
    import re
    from sqlalchemy import func, literal_column, or_

    D = KnowledgeDocument
    words = list(dict.fromkeys(re.findall(r"[^_\W]{3,}", question.lower())))[:24]
    if "much" in words:
        words.extend(["price", "pricing", "cost"])
    if "install" in words:
        words.append("installation")
    if not words:
        return []
    query = db.query(D).filter_by(organization_id=org, published=True)
    if db.get_bind().dialect.name == "postgresql":
        lang = literal_column("'simple'")
        vector = func.to_tsvector(lang, D.title + literal_column("' '") + D.content)
        tsq = func.to_tsquery(lang, " | ".join(words))
        query = query.filter(vector.op("@@")(tsq)).order_by(
            func.ts_rank(vector, tsq).desc()
        )
    else:
        query = query.filter(
            or_(*[(D.title + " " + D.content).ilike("%" + w + "%") for w in words])
        )
    return query.populate_existing().order_by(D.created_at.desc(), D.id).limit(5).all()
