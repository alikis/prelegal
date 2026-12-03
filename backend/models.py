from pydantic import BaseModel


class NDAFields(BaseModel):
    party1_company: str = ""
    party1_name: str = ""
    party1_title: str = ""
    party1_address: str = ""
    party2_company: str = ""
    party2_name: str = ""
    party2_title: str = ""
    party2_address: str = ""
    purpose: str = ""
    effective_date: str = ""
    nda_term: str = ""
    confidentiality_term: str = ""
    governing_law: str = ""
    jurisdiction: str = ""


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    fields: NDAFields = NDAFields()


class ChatResponse(BaseModel):
    reply: str
    fields: NDAFields


class RenderedDocument(BaseModel):
    content: str
    is_complete: bool
