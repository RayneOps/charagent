"""AI provider selection.

Only `mock` and `nvidia` can be selected. There is no fallback between providers:
if NVIDIA is selected and fails, the request fails with an explicit error and no AI
reply is stored. Every result carries the `provider` and `model` that produced it.
"""
from typing import Optional

from config import settings, ACTIVE_AI_PROVIDERS, DISABLED_AI_PROVIDERS


class AIProviderError(Exception):
    """The selected provider could not produce a result (upstream, network or parse failure)."""

    status_code = 502

    def __init__(self, provider: str, message: str):
        self.provider = provider
        self.message = message
        super().__init__(f"[{provider}] {message}")


class AIProviderConfigError(AIProviderError):
    """The selected provider is misconfigured or disabled."""

    status_code = 503


_PLACEHOLDER_MARKERS = ("mock", "changeme", "change-me", "your_", "your-", "placeholder", "xxxx")


def looks_like_placeholder(value: Optional[str]) -> bool:
    if not value or not value.strip():
        return True
    v = value.strip().lower()
    return any(m in v for m in _PLACEHOLDER_MARKERS)


DISABLED_REASON = {
    "grok": "Grok (xAI) is disabled. Its configuration slot (XAI_API_KEY) is kept for future "
            "integration, but no adapter is active. Use DEFAULT_AI_PROVIDER=nvidia or mock.",
    "openrouter": "OpenRouter is disabled. Its configuration slot (OPENROUTER_API_KEY) is kept for "
                  "future integration, but no adapter is active. Use DEFAULT_AI_PROVIDER=nvidia or mock.",
}


def get_ai_service():
    provider = settings.ai_provider
    if provider == "mock":
        from services.ai_service import MockAIService
        return MockAIService()
    if provider == "nvidia":
        from services.nvidia_service import NVIDIAService
        return NVIDIAService()
    if provider in DISABLED_AI_PROVIDERS:
        raise AIProviderConfigError(provider, DISABLED_REASON[provider])
    raise AIProviderConfigError(provider, f"Unknown AI provider {provider!r}. Use one of {ACTIVE_AI_PROVIDERS}.")


def provider_status() -> dict:
    """Non-secret description of the active AI configuration (safe to expose on /health)."""
    provider = settings.ai_provider
    status = {
        "provider": provider,
        "live": provider == "nvidia",
        "model": None,
        "configured": True,
        "problems": [],
        "available_providers": list(ACTIVE_AI_PROVIDERS),
        "disabled_providers": list(DISABLED_AI_PROVIDERS),
    }
    if provider == "mock":
        status["model"] = "mock-rules-v1"
    elif provider == "nvidia":
        status["model"] = settings.NVIDIA_MODEL.strip() or None
        status["base_url"] = settings.NVIDIA_BASE_URL
        if looks_like_placeholder(settings.NVIDIA_API_KEY):
            status["problems"].append("NVIDIA_API_KEY is missing or a placeholder")
        if not settings.NVIDIA_MODEL.strip():
            status["problems"].append("NVIDIA_MODEL is not set")
    else:
        status["live"] = False
        status["problems"].append(DISABLED_REASON.get(provider, f"Unknown provider {provider!r}"))
    status["configured"] = not status["problems"]
    return status
