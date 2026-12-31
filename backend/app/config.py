import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]
load_dotenv(ROOT_DIR / ".env")


class Config:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL") or "gemini-3.5-flash-lite"
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN") or "http://localhost:5173"
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # reject uploads over 5 MB
    DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{(ROOT_DIR / 'data' / 'careergraph.db').as_posix()}"
    FRONTEND_DIST = os.getenv("FRONTEND_DIST") or str(ROOT_DIR / "frontend" / "dist")

    