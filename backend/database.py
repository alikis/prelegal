import os
from pathlib import Path

from sqlmodel import SQLModel, create_engine

DB_PATH = Path(os.getenv("DB_PATH", "/data/prelegal.db"))
engine = create_engine(f"sqlite:///{DB_PATH}", echo=False)


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    SQLModel.metadata.create_all(engine)
