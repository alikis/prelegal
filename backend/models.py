from pydantic import BaseModel, Field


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


class GenericChatRequest(BaseModel):
    messages: list[ChatMessage]
    fields: dict[str, str] = Field(default_factory=dict)


class GenericChatResponse(BaseModel):
    reply: str
    fields: dict[str, str]


class GenericRenderRequest(BaseModel):
    fields: dict[str, str] = Field(default_factory=dict)
