from pydantic_settings import BaseSettings, SettingsConfigDict

# AI providers. Only "mock" and "nvidia" are active. Grok and OpenRouter keep their
# configuration slots for future integration but cannot be selected at runtime.
ACTIVE_AI_PROVIDERS = ("mock", "nvidia")
DISABLED_AI_PROVIDERS = ("grok", "openrouter")

# Outbound delivery (WhatsApp / email). "live" is intentionally not a valid value:
# no live sender exists in this codebase, and local testing must never reach real customers.
OUTBOUND_MODES = ("disabled", "mock")

INSECURE_SECRET_DEFAULTS = {
    "",
    "dev-secret-key-change-me",
    "dev-secret-key",
    "super-secret-key-change-in-production",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_ENV: str = "development"  # development | test | production

    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@db:5432/rayneops_chat_db"
    REDIS_URL: str = "redis://redis:6379/0"

    APP_SECRET_KEY: str = "dev-secret-key-change-me"
    ACCESS_TOKEN_HOURS: int = 24
    ENCRYPTION_KEY: str = ""  # reserved for channel-credential encryption (not used yet)

    PUBLIC_APP_URL: str = "http://localhost:3001"
    CORS_ORIGINS: str = "http://localhost:3001"  # comma-separated

    # mock | nvidia   (grok / openrouter are recognised but disabled)
    DEFAULT_AI_PROVIDER: str = "mock"

    # NVIDIA NIM (OpenAI-compatible chat completions API)
    NVIDIA_API_KEY: str = ""
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    # No default on purpose: the model must be chosen explicitly and checked against
    # GET {NVIDIA_BASE_URL}/models (see /health/ai?verify=true).
    NVIDIA_MODEL: str = ""
    NVIDIA_TIMEOUT: int = 60
    NVIDIA_MAX_TOKENS: int = 512
    NVIDIA_TEMPERATURE: float = 0.3

    # Disabled providers: kept so the integration can be re-enabled later.
    XAI_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""

    OUTBOUND_MODE: str = "disabled"

    @property
    def ai_provider(self) -> str:
        return (self.DEFAULT_AI_PROVIDER or "mock").strip().lower()

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.strip().lower() == "production"

    def startup_errors(self) -> list[str]:
        """Configuration problems that must stop the API from starting."""
        errors: list[str] = []
        if self.OUTBOUND_MODE not in OUTBOUND_MODES:
            errors.append(
                f"OUTBOUND_MODE={self.OUTBOUND_MODE!r} is not allowed. Use one of {OUTBOUND_MODES}; "
                "live outbound delivery is not implemented."
            )
        known = ACTIVE_AI_PROVIDERS + DISABLED_AI_PROVIDERS
        if self.ai_provider not in known:
            errors.append(f"DEFAULT_AI_PROVIDER={self.ai_provider!r} is unknown. Use 'mock' or 'nvidia'.")
        if self.is_production:
            if self.APP_SECRET_KEY in INSECURE_SECRET_DEFAULTS or len(self.APP_SECRET_KEY) < 32:
                errors.append("APP_SECRET_KEY must be a random value of at least 32 characters in production.")
            if self.ai_provider == "mock":
                errors.append("DEFAULT_AI_PROVIDER=mock is not allowed in production.")
            if "*" in self.cors_origins:
                errors.append("CORS_ORIGINS must not contain '*' in production.")
        return errors


settings = Settings()
