import uuid
from datetime import datetime, timedelta
from models import Checkout, Subscription
from routers.providers import apply_charge
from services.entitlements import access


def test_periods(db, make_tenant):
    _, org = make_tenant()
    sub = db.query(Subscription).one()
    sub.replies_used = 27
    first = Checkout(
        org=uuid.UUID(org),
        email="owner@example.test",
        reference="first",
        plan="fixture",
    )
    db.add(first)
    data = {"paid_at": "2025-01-31T12:00:00Z"}
    apply_charge(db, first, data)
    assert sub.current_period_end == datetime(2025, 2, 28, 12) and sub.replies_used == 0
    sub.replies_used = 9
    db.commit()
    apply_charge(db, first, data)
    assert sub.replies_used == 9
    sub.status = "past_due"
    end = sub.current_period_end
    assert access(sub, end) == "grace"
    assert access(sub, end + timedelta(days=3)) == "expired"
    sub.status = "cancelling"
    assert access(sub, end - timedelta(seconds=1)) == "paid"
    assert access(sub, end) == "expired"
    db.commit()
    second = Checkout(
        org=uuid.UUID(org),
        email="owner@example.test",
        reference="second",
        plan="fixture",
    )
    db.add(second)
    apply_charge(db, second, {"paid_at": "2025-02-28T12:00:00Z"})
    assert (
        sub.status == "active"
        and sub.replies_used == 0
        and sub.current_period_end == datetime(2025, 3, 28, 12)
    )
