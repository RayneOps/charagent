"""Deterministic mock AI provider for local development and tests.

Responses are clearly labelled provider="mock" and prefixed "[MOCK"; nothing here calls
an external service.
"""
from typing import Any, Dict, List

from services.approval_policy import requires_approval


class MockAIService:
    provider = "mock"
    model = "mock-rules-v1"

    async def classify_message(self, content: str) -> str:
        text = content.lower()
        if "human" in text or "agent" in text or "speak to someone" in text:
            return "HUMAN_ASSISTANCE_REQUEST"
        if "complaint" in text or "terrible" in text or "bad" in text:
            return "COMPLAINT"
        if "price" in text or "cost" in text or "how much" in text:
            return "PRICING_INQUIRY"
        if "support" in text or "issue" in text or "help" in text or "broken" in text:
            return "SUPPORT_REQUEST"
        return "PRODUCT_INQUIRY"

    async def generate_response(self, business_profile: Any, knowledge_docs: List[Any],
                                customer_message: str, classification: str) -> Dict[str, Any]:
        biz_name = business_profile.business_name if business_profile else "Our Business"
        context = " ".join(d.content for d in knowledge_docs) if knowledge_docs else "Standard business operations apply."
        reply = (f"[MOCK AI REPLY] Hello! Thank you for reaching out to {biz_name}. Regarding your query "
                 f"({customer_message}), based on our business information: {context[:200]}... "
                 f"How else can we assist you today?")
        return {
            "reply": reply,
            "classification": classification,
            "requires_approval": requires_approval(classification, business_profile),
            "confidence": None,
            "provider": self.provider,
            "model": self.model,
        }

    async def run_training_assistant(self, conversation_history: List[Dict[str, str]], user_input: str) -> str:
        text = user_input.lower()
        if "solar" in text or "sell" in text:
            return "[MOCK] That's great! What types of products do you offer, and what are their price ranges?"
        if "price" in text or "cost" in text:
            return "[MOCK] Got it. Do you have standard pricing or do customers need to request a custom quotation?"
        return "[MOCK] Thank you. Is there any specific policy or operating hours customers should be aware of?"
