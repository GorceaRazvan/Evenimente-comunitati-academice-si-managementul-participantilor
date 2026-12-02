from datetime import datetime, timezone
from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR / 'unimeet.db'}")
SECRET_KEY = os.getenv("SECRET_KEY", "unimeet-development-secret")
TOKEN_TTL_MINUTES = int(os.getenv("TOKEN_TTL_MINUTES", "480"))


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)
