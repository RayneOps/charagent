import uuid
import pytest
from fastapi import HTTPException
from services.usage import reserve, finish
from models import Subscription


def test_reservations(make_tenant, db):
    _, org = make_tenant()
    org = uuid.UUID(org)
    sub = db.query(Subscription).one()
    sub.monthly_reply_limit = 1
    db.commit()
    ticket = reserve(db, org, "request1")
    with pytest.raises(HTTPException) as e:
        reserve(db, org, "request2")
    assert e.value.status_code == 402
    finish(db, ticket, False)
    db.commit()
    ticket = reserve(db, org, "request1")
    finish(db, ticket, True)
    db.commit()
    assert sub.replies_used == 1
    with pytest.raises(HTTPException) as e:
        reserve(db, org, "request1")
    assert e.value.status_code == 409
    ticket = reserve(db, org, "preview", "preview")
    finish(db, ticket, True)
    db.commit()
    assert sub.replies_used == 1
