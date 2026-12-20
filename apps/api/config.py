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
    model_config = SettingsConfigDict(
        env_file=".env", extra="ignore", hide_input_in_errors=True
    )

    APP_ENV: str = "development"
    DOMAIN: str = ""
    APP_NAME: str = "CharAgent"
    APP_URL: str = "http://localhost:3001"
    API_INTERNAL_URL: str = "http://api:8000"
    DEFAULT_TIMEZONE: str = "Africa/Lagos"
    LOG_LEVEL: str = "INFO"
    POSTGRES_HOST: str = "db"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "charagent"
    POSTGRES_USER: str = "charagent"
    POSTGRES_PASSWORD: str = ""
    REDIS_HOST: str = "redis"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = ""
    SESSION_SECRET: str = ""
    SESSION_TTL_MINUTES: int = 720
    CHANNEL_KEY_ID: str = "1"
    CHANNEL_ENCRYPTION_KEY: str = ""
    CHANNEL_PREVIOUS_KEYS_JSON: str = "{}"
    AI_ENABLED: bool = False
    AI_PROVIDER: str = "nvidia"
    NVIDIA_API_KEY: str = ""
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    NVIDIA_MODEL: str = "meta/llama-3.3-70b-instruct"
    NVIDIA_TIMEOUT_SECONDS: int = 25
    NVIDIA_MAX_TOKENS: int = 600
    NVIDIA_TEMPERATURE: float = 0.2
    NVIDIA_MAX_INPUT_TOKENS: int = 6000
    NVIDIA_MAX_CONCURRENCY: int = 3
    NVIDIA_PRODUCTION_AUTHORIZED: bool = False
    WHATSAPP_ENABLED: bool = False
    OUTBOUND_ENABLED: bool = False
    AUTO_REPLY_ENABLED: bool = False
    META_APP_ID: str = ""
    META_APP_SECRET: str = ""
    META_GRAPH_VERSION: str = ""
    META_WEBHOOK_VERIFY_TOKEN: str = ""
    META_EMBEDDED_SIGNUP_CONFIG_ID: str = ""
    META_REDIRECT_URI: str = ""
    META_TEST_ORG_ID: str = ""
    META_TEST_WABA_ID: str = ""
    META_TEST_PHONE_NUMBER_ID: str = ""
    META_TEST_ACCESS_TOKEN: str = ""
    BILLING_ENABLED: bool = False
    PAYSTACK_SECRET_KEY: str = ""
    PAYSTACK_PLAN_CODE_BUSINESS: str = ""
    BUSINESS_MONTHLY_KOBO: int = 2500000
    BUSINESS_AI_REPLY_LIMIT: int = 1500
    BUSINESS_SEAT_LIMIT: int = 3
    BILLING_GRACE_DAYS: int = 3
    MAIL_CATCHER_HOST: str = "mailpit"
    MAIL_ENABLED: bool = False
    BREVO_API_KEY: str = ""
    MAIL_FROM: str = ""
    SUPPORT_EMAIL: str = ""
    SENTRY_DSN: str = ""
    MESSAGE_RETENTION_DAYS: int = 90
    BACKUP_RETENTION_DAYS: int = 14
    BACKUP_REPOSITORY: str = ""
    BACKUP_PASSWORD: str = ""
    # Transitional aliases for the old compose file and independent test databases.
    DATABASE_URL: str = ""
    REDIS_URL: str = ""
    APP_SECRET_KEY: str = ""
    PUBLIC_APP_URL: str = ""
    CORS_ORIGINS: str = ""
    DEFAULT_AI_PROVIDER: str = ""
    NVIDIA_TIMEOUT: int = 0
    OUTBOUND_MODE: str = "disabled"

    def model_post_init(self, context):
        from urllib.parse import quote

        self.PUBLIC_APP_URL = self.PUBLIC_APP_URL or self.APP_URL
        self.CORS_ORIGINS = self.PUBLIC_APP_URL
        self.APP_SECRET_KEY = self.SESSION_SECRET or self.APP_SECRET_KEY
        self.NVIDIA_TIMEOUT = self.NVIDIA_TIMEOUT or self.NVIDIA_TIMEOUT_SECONDS
        user = quote(self.POSTGRES_USER, safe="")
        password = quote(self.POSTGRES_PASSWORD, safe="")
        self.DATABASE_URL = (
            self.DATABASE_URL
            or f"postgresql+psycopg2://{user}:{password}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{quote(self.POSTGRES_DB, safe='')}"
        )
        auth = (
            ":" + quote(self.REDIS_PASSWORD, safe="") + "@"
            if self.REDIS_PASSWORD
            else ""
        )
        self.REDIS_URL = (
            self.REDIS_URL or f"redis://{auth}{self.REDIS_HOST}:{self.REDIS_PORT}/0"
        )
        self.DEFAULT_AI_PROVIDER = self.DEFAULT_AI_PROVIDER or (
            self.AI_PROVIDER
            if self.AI_ENABLED
            else ("off" if self.is_production else "mock")
        )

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
        known = ACTIVE_AI_PROVIDERS + ("off",)
        if self.ai_provider not in known:
            errors.append(
                f"DEFAULT_AI_PROVIDER={self.ai_provider!r} is unknown. Use 'mock' or 'nvidia'."
            )
        if self.is_production:
            if (
                self.APP_SECRET_KEY in INSECURE_SECRET_DEFAULTS
                or len(self.APP_SECRET_KEY) < 32
            ):
                errors.append(
                    "APP_SECRET_KEY must be a random value of at least 32 characters in production."
                )
            if self.ai_provider == "mock":
                errors.append("DEFAULT_AI_PROVIDER=mock is not allowed in production.")
            if "*" in self.cors_origins:
                errors.append("CORS_ORIGINS must not contain '*' in production.")
        import base64
        from urllib.parse import urlparse

        if self.APP_ENV not in {"test", "development", "production"}:
            errors.append("APP_ENV invalid")
        if (
            self.AI_PROVIDER != "nvidia"
            or self.NVIDIA_BASE_URL != "https://integrate.api.nvidia.com/v1"
        ):
            errors.append("AI_PROVIDER or NVIDIA_BASE_URL invalid")
        if self.SESSION_TTL_MINUTES < 1 or not 1 <= self.NVIDIA_TIMEOUT <= 60:
            errors.append("SESSION_TTL_MINUTES or NVIDIA_TIMEOUT_SECONDS invalid")
        if self.AI_ENABLED and (not self.NVIDIA_API_KEY or not self.NVIDIA_MODEL):
            errors.append("NVIDIA_API_KEY and NVIDIA_MODEL required")
        if self.CHANNEL_ENCRYPTION_KEY or self.is_production:
            try:
                if (
                    len(base64.b64decode(self.CHANNEL_ENCRYPTION_KEY, validate=True))
                    != 32
                ):
                    raise ValueError()
            except ValueError:
                errors.append("CHANNEL_ENCRYPTION_KEY invalid")
        if self.BILLING_ENABLED and (
            not self.PAYSTACK_SECRET_KEY.startswith(
                "sk_live_" if self.is_production else "sk_test_"
            )
            or not self.PAYSTACK_PLAN_CODE_BUSINESS.startswith("PLN_")
        ):
            errors.append("Paystack mode or plan invalid")
        if self.WHATSAPP_ENABLED and not all(
            (
                self.META_APP_ID,
                self.META_APP_SECRET,
                self.META_GRAPH_VERSION,
                self.META_WEBHOOK_VERIFY_TOKEN,
            )
        ):
            errors.append("Meta configuration incomplete")
        if (
            self.is_production
            and self.MAIL_ENABLED
            and not (self.BREVO_API_KEY and "@" in self.MAIL_FROM)
        ):
            errors.append("Mail configuration incomplete")
        if self.is_production:
            origin = urlparse(self.PUBLIC_APP_URL)
            if (
                origin.scheme != "https"
                or not origin.hostname
                or origin.path
                or origin.username
                or origin.query
                or origin.fragment
            ):
                errors.append("APP_URL must be an HTTPS origin")
            if (
                min(
                    map(
                        len,
                        (
                            self.POSTGRES_PASSWORD,
                            self.REDIS_PASSWORD,
                            self.SESSION_SECRET,
                        ),
                    )
                )
                < 32
            ):
                errors.append(
                    "Strong POSTGRES_PASSWORD REDIS_PASSWORD SESSION_SECRET required"
                )
            if (
                self.META_TEST_ACCESS_TOKEN
                or self.META_TEST_PHONE_NUMBER_ID
                or self.META_TEST_WABA_ID
            ):
                errors.append("META_TEST settings forbidden")
            if (
                self.ai_provider != "off"
                or self.OUTBOUND_MODE != "disabled"
                or self.OUTBOUND_ENABLED
                or self.AUTO_REPLY_ENABLED
            ):
                errors.append(
                    "Production inference and sends are locked pending acceptance"
                )
            if not self.MAIL_ENABLED:
                errors.append("Public registration requires mail")
        import json

        try:
            previous = json.loads(self.CHANNEL_PREVIOUS_KEYS_JSON or "{}")
            if (
                not isinstance(previous, dict)
                or self.CHANNEL_KEY_ID in previous
                or any(
                    len(base64.b64decode(v, validate=True)) != 32
                    for v in previous.values()
                )
            ):
                raise ValueError()
        except (ValueError, TypeError):
            errors.append("Invalid previous key map")
        if (
            not 1 <= self.NVIDIA_MAX_CONCURRENCY <= 16
            or not 1 <= self.NVIDIA_MAX_INPUT_TOKENS <= 32000
        ):
            errors.append("Model resource limits invalid")
        if (
            self.BUSINESS_MONTHLY_KOBO != 2500000
            or self.BUSINESS_SEAT_LIMIT != 3
            or self.BUSINESS_AI_REPLY_LIMIT != 1500
        ):
            errors.append("Invalid pilot entitlements")
        return errors


settings = Settings()
