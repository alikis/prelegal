import json
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from chat import run_chat
from database import init_db
from doc_config import DOC_CONFIGS
from generic_chat import run_generic_chat
from generic_renderer import render_generic_doc
from models import ChatRequest, GenericChatRequest, GenericRenderRequest, NDAFields
from renderer import render_mutual_nda

load_dotenv(Path(__file__).parent.parent / ".env")

app = FastAPI(title="Prelegal API")

init_db()

STATIC_DIR = Path(__file__).parent / "static"
_here = Path(__file__).parent
CATALOG_PATH = _here.parent / "catalog.json" if (_here.parent / "catalog.json").exists() else Path("/app/catalog.json")

_NDA_SLUGS = {"mutual-nda", "mutual-nda-coverpage"}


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


@app.post("/api/chat/{doc_slug}")
def chat_doc(doc_slug: str, req: GenericChatRequest):
    if doc_slug in _NDA_SLUGS:
        try:
            nda_fields = NDAFields(**{k: req.fields.get(k, "") for k in NDAFields.model_fields})
            resp = run_chat(req.messages, nda_fields)
            return {"reply": resp.reply, "fields": resp.fields.model_dump()}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    if doc_slug not in DOC_CONFIGS:
        raise HTTPException(status_code=404, detail=f"Document type '{doc_slug}' not found")
    try:
        messages = [{"role": m.role, "content": m.content} for m in req.messages]
        return run_generic_chat(doc_slug, messages, req.fields)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/document/{doc_slug}/render")
def render_doc(doc_slug: str, req: GenericRenderRequest):
    if doc_slug in _NDA_SLUGS:
        nda_fields = NDAFields(**{k: req.fields.get(k, "") for k in NDAFields.model_fields})
        return render_mutual_nda(nda_fields)
    if doc_slug not in DOC_CONFIGS:
        raise HTTPException(status_code=404, detail=f"Document type '{doc_slug}' not found")
    return render_generic_doc(doc_slug, req.fields)


if STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
