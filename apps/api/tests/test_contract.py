from pathlib import Path
from config import Settings


def test_contract():
    example = next(p / ".env.example" for p in Path(__file__).resolve().parents if (p / ".env.example").is_file())
    for line in example.read_text().splitlines():
        assert line.split("=")[0] in Settings.model_fields
    cfg = Settings(
        _env_file=None,
        DATABASE_URL="",
        REDIS_URL="",
        POSTGRES_PASSWORD="a/b@",
        REDIS_PASSWORD="a/b@",
    )
    assert "a%2Fb%40" in cfg.DATABASE_URL and "a%2Fb%40" in cfg.REDIS_URL
    assert not cfg.startup_errors()
