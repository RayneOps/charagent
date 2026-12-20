"""Run from the root with --init or --check. Never prints configuration values."""

import argparse
import base64
import os
from pathlib import Path
import secrets

parser = argparse.ArgumentParser()
mode = parser.add_mutually_exclusive_group(required=True)
mode.add_argument("--init", action="store_true")
mode.add_argument("--check", action="store_true")
args = parser.parse_args()
if args.init:
    source = Path(".env.example").read_text()
    for name in (
        "SESSION_SECRET",
        "POSTGRES_PASSWORD",
        "REDIS_PASSWORD",
        "META_WEBHOOK_VERIFY_TOKEN",
        "CHANNEL_ENCRYPTION_KEY",
    ):
        secret = (
            base64.b64encode(secrets.token_bytes(32)).decode()
            if name == "CHANNEL_ENCRYPTION_KEY"
            else secrets.token_urlsafe(36)
        )
        source = source.replace(name + "=\n", name + "=" + secret + "\n")
    with os.fdopen(
        os.open(".env", os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w"
    ) as file:
        file.write(source)
try:
    from config import settings

    errors = settings.startup_errors()
except Exception:
    raise SystemExit("Configuration failed to parse. Check field formats.") from None
if errors:
    raise SystemExit("Invalid configuration. Review service requirements.")
print("Configuration validation passed")
