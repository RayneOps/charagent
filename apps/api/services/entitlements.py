from datetime import timedelta
from config import settings


def access(sub, now):
    if not sub or not sub.current_period_end:
        return "inactive"
    if (
        sub.status in ("active", "past_due", "cancelling")
        and now < sub.current_period_end
    ):
        return "paid"
    if sub.status == "past_due" and now < sub.current_period_end + timedelta(
        days=settings.BILLING_GRACE_DAYS
    ):
        return "grace"
    return "expired"
