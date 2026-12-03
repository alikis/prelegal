import json
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from chat import run_chat
from database import init_db
from models import ChatRequest, NDAFields
from renderer import render_mutual_nda

load_dotenv(Path(__file__).parent.parent / ".env")

app = FastAPI(title="Prelegal API")

init_db()

STATIC_DIR = Path(__file__).parent / "static"
_here = Path(__file__).parent
CATALOG_PATH = _here.parent / "catalog.json" if (_here.parent / "catalog.json").exists() else Path("/app/catalog.json")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/catalog")
def get_catalog():
    return json.loads(CATALOG_PATH.read_text())


@app.post("/api/chat/mutual-nda")
def chat_mutual_nda(req: ChatRequest):
    try:
        return run_chat(req.messages, req.fields)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/document/mutual-nda/render")
def render_nda(fields: NDAFields):
    return render_mutual_nda(fields)


if STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
