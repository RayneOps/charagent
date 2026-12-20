"""Single source of truth for whether an AI reply needs human approval before delivery."""

CLASSIFICATIONS = (
    "HUMAN_ASSISTANCE_REQUEST",
    "COMPLAINT",
    "PRICING_INQUIRY",
    "SUPPORT_REQUEST",
    "PRODUCT_INQUIRY",
)
UNCLASSIFIED = "UNCLASSIFIED"

# Always require a human, regardless of the workspace's autonomy level:
# complaints, explicit human requests, quotations/pricing, and anything the model
# could not classify reliably.
ALWAYS_REQUIRE_APPROVAL = {"COMPLAINT", "HUMAN_ASSISTANCE_REQUEST", "PRICING_INQUIRY", UNCLASSIFIED}

AUTONOMY_LEVELS = ("approval_required", "auto")


def requires_approval(classification: str, business_profile) -> bool:
    if classification in ALWAYS_REQUIRE_APPROVAL:
        return True
    autonomy = getattr(business_profile, "autonomy_level", None) if business_profile else None
    return autonomy != "auto"
