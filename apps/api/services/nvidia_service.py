"""NVIDIA NIM adapter (OpenAI-compatible Chat Completions API).

Endpoint: POST {NVIDIA_BASE_URL}/chat/completions   (default base: https://integrate.api.nvidia.com/v1)
Auth:     Authorization: Bearer <NVIDIA_API_KEY>
Response: {"choices": [{"message": {"content": "..."}, "finish_reason": "..."}], "usage": {...}}

Failures raise AIProviderError / AIProviderConfigError. This module never returns a
mock or canned reply.
"""
import re
from typing import Any, Dict, List, Optional

import httpx

from config import settings
from services.ai_provider import AIProviderError, AIProviderConfigError, looks_like_placeholder
from services.approval_policy import CLASSIFICATIONS, UNCLASSIFIED, requires_approval

PROVIDER = "nvidia"
_THINK_BLOCK = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


def parse_classification(text: str) -> str:
    """Map free-form model output to a known label. Unrecognised output -> UNCLASSIFIED
    (which always requires approval), never a silent default to a 'safe-looking' label."""
    upper = _THINK_BLOCK.sub("", text or "").upper()
    found = [label for label in CLASSIFICATIONS if re.search(rf"\b{label}\b", upper)]
    if len(found) == 1:
        return found[0]
    return UNCLASSIFIED


def extract_content(data: Any) -> str:
    """Validate and extract assistant text from a chat-completions response body."""
    if not isinstance(data, dict):
        raise AIProviderError(PROVIDER, "Response body is not a JSON object")
    choices = data.get("choices")
    if not isinstance(choices, list) or not choices:
        raise AIProviderError(PROVIDER, "Response contained no choices")
    first = choices[0] if isinstance(choices[0], dict) else {}
    message = first.get("message") if isinstance(first.get("message"), dict) else {}
    content = message.get("content")
    if not isinstance(content, str):
        raise AIProviderError(PROVIDER, f"Response message has no text content (finish_reason={first.get('finish_reason')!r})")
    content = _THINK_BLOCK.sub("", content).strip()
    if not content:
        raise AIProviderError(PROVIDER, f"Model returned empty content (finish_reason={first.get('finish_reason')!r})")
    return content


class NVIDIAService:
    provider = PROVIDER
    # Tests inject an httpx.MockTransport here; production leaves it None.
    transport: Optional[httpx.AsyncBaseTransport] = None

    def __init__(self):
        self.api_key = settings.NVIDIA_API_KEY.strip()
        self.base_url = settings.NVIDIA_BASE_URL.strip().rstrip("/")
        self.model = settings.NVIDIA_MODEL.strip()
        self.timeout = settings.NVIDIA_TIMEOUT
        if looks_like_placeholder(self.api_key):
            raise AIProviderConfigError(PROVIDER, "NVIDIA_API_KEY is missing or is a placeholder value. "
                                                  "Set a real key, or set DEFAULT_AI_PROVIDER=mock for mock mode.")
        if not self.model:
            raise AIProviderConfigError(PROVIDER, "NVIDIA_MODEL is not set. Choose a model ID listed by "
                                                  f"GET {self.base_url}/models.")
        if not self.base_url.startswith("https://") and not self.base_url.startswith("http://localhost"):
            raise AIProviderConfigError(PROVIDER, "NVIDIA_BASE_URL must use https")

    def _headers(self) -> Dict[str, str]:
        return {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json", "Accept": "application/json"}

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=self.timeout, transport=self.transport)

    async def _post_chat(self, messages: List[Dict[str, str]], max_tokens: int, temperature: float) -> str:
        payload = {"model": self.model, "messages": messages, "max_tokens": max_tokens,
                   "temperature": temperature, "stream": False}
        try:
            async with self._client() as client:
                resp = await client.post(f"{self.base_url}/chat/completions", headers=self._headers(), json=payload)
        except httpx.TimeoutException:
            raise AIProviderError(PROVIDER, f"Request timed out after {self.timeout}s")
        except httpx.HTTPError as e:
            raise AIProviderError(PROVIDER, f"Request failed: {type(e).__name__}")

        if resp.status_code in (401, 403):
            raise AIProviderError(PROVIDER, f"NVIDIA rejected the API key (HTTP {resp.status_code})")
        if resp.status_code == 404:
            raise AIProviderError(PROVIDER, f"Model {self.model!r} not found or not available to this key (HTTP 404)")
        if resp.status_code == 429:
            raise AIProviderError(PROVIDER, "Rate limited by NVIDIA (HTTP 429)")
        if resp.status_code >= 400:
            raise AIProviderError(PROVIDER, f"HTTP {resp.status_code}: {resp.text[:300]}")
        try:
            data = resp.json()
        except ValueError:
            raise AIProviderError(PROVIDER, "Response was not valid JSON")
        return extract_content(data)

    async def classify_message(self, content: str) -> str:
        labels = "\n".join(f"- {c}" for c in CLASSIFICATIONS)
        text = await self._post_chat([
            {"role": "system", "content": "You classify customer messages. Reply with exactly one label from the list and nothing else."},
            {"role": "user", "content": f"Labels:\n{labels}\n\nCustomer message:\n\"\"\"{content}\"\"\"\n\nLabel:"},
        ], max_tokens=16, temperature=0.0)
        return parse_classification(text)

    async def generate_response(self, business_profile: Any, knowledge_docs: List[Any],
                                customer_message: str, classification: str) -> Dict[str, Any]:
        tone = business_profile.ai_tone if business_profile else "professional"
        biz_name = business_profile.business_name if business_profile else "the business"
        context = "\n\n".join(f"## {d.title}\n{d.content}" for d in knowledge_docs) if knowledge_docs else "(no business knowledge provided)"
        reply = await self._post_chat([
            {"role": "system", "content": (
                f"You are a customer-service assistant for {biz_name}. Tone: {tone}. "
                "Answer ONLY from the business knowledge below. If the answer is not in it, say you will "
                "check with the team. Never invent prices, policies or commitments. Be concise.\n\n"
                f"Business knowledge:\n{context}")},
            {"role": "user", "content": customer_message},
        ], max_tokens=settings.NVIDIA_MAX_TOKENS, temperature=settings.NVIDIA_TEMPERATURE)
        return {
            "reply": reply,
            "classification": classification,
            "requires_approval": requires_approval(classification, business_profile),
            "confidence": None,  # the API does not return a calibrated confidence; do not fabricate one
            "provider": self.provider,
            "model": self.model,
        }

    async def run_training_assistant(self, conversation_history: List[Dict[str, str]], user_input: str) -> str:
        messages = [{"role": "system", "content": "You are a business onboarding assistant configuring an AI customer-service "
                                                  "employee. Ask one relevant follow-up question at a time."}]
        messages += [m for m in conversation_history if m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str)]
        messages.append({"role": "user", "content": user_input})
        return await self._post_chat(messages, max_tokens=settings.NVIDIA_MAX_TOKENS, temperature=settings.NVIDIA_TEMPERATURE)

    async def verify_model(self) -> Dict[str, Any]:
        """GET /models and confirm the configured model ID is served. Makes one read-only request."""
        try:
            async with self._client() as client:
                resp = await client.get(f"{self.base_url}/models", headers=self._headers())
        except httpx.HTTPError as e:
            raise AIProviderError(PROVIDER, f"Model listing failed: {type(e).__name__}")
        if resp.status_code >= 400:
            raise AIProviderError(PROVIDER, f"Model listing returned HTTP {resp.status_code}")
        try:
            ids = sorted(m["id"] for m in resp.json().get("data", []) if isinstance(m, dict) and "id" in m)
        except (ValueError, AttributeError):
            raise AIProviderError(PROVIDER, "Model listing was not valid JSON")
        return {"model": self.model, "model_listed": self.model in ids, "models_available": len(ids)}
