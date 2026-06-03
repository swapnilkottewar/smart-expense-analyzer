import os
from pathlib import Path

from dotenv import load_dotenv


ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
DATABASE_PATH = DATABASE_DIR / "expenses.db"
SCHEMA_PATH = BASE_DIR / "database" / "schema.sql"


class Config:
    SECRET_KEY = "dev-secret-key"
    JSON_SORT_KEYS = False
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
