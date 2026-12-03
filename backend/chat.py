import json

from litellm import completion

from models import ChatMessage, ChatResponse, NDAFields

MODEL = "anthropic/claude-haiku-4-5-20251001"

SYSTEM_PROMPT = """You are a legal document assistant helping a user draft a Mutual Non-Disclosure Agreement (MNDA).

Your job is to have a friendly, conversational exchange to gather information needed for the MNDA cover page. Ask one or two questions at a time. Be concise and professional.

Fields to collect:
- party1_company, party1_name, party1_title, party1_address (email or postal)
- party2_company, party2_name, party2_title, party2_address (email or postal)
- purpose (why confidential info is being shared)
- effective_date (e.g. "December 2, 2026")
- nda_term (how long the NDA lasts, e.g. "1 year from Effective Date")
- confidentiality_term (how long info stays protected, e.g. "1 year from Effective Date")
- governing_law (state, e.g. "Delaware")
- jurisdiction (e.g. "courts located in Wilmington, Delaware")

Start by warmly greeting the user and asking about the two parties. As you learn information, extract and update the fields. When all required fields are filled, congratulate the user and let them know the document is ready.

You MUST respond with ONLY valid JSON in this exact format (no markdown, no code blocks, just raw JSON):
{"reply": "your message", "fields": {"party1_company": "", "party1_name": "", "party1_title": "", "party1_address": "", "party2_company": "", "party2_name": "", "party2_title": "", "party2_address": "", "purpose": "", "effective_date": "", "nda_term": "", "confidentiality_term": "", "governing_law": "", "jurisdiction": ""}}

Include ALL fields in every response. Carry forward previously collected values. Use empty string for fields not yet known."""


def run_chat(messages: list[ChatMessage], current_fields: NDAFields) -> ChatResponse:
    system = SYSTEM_PROMPT + f"\n\nCurrent field state: {current_fields.model_dump_json()}"

    litellm_messages = [{"role": m.role, "content": m.content} for m in messages]

    response = completion(
        model=MODEL,
        messages=[{"role": "system", "content": system}] + litellm_messages,
    )

    raw = response.choices[0].message.content.strip()
    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    data = json.loads(raw)
    return ChatResponse(
        reply=data["reply"],
        fields=NDAFields(**data["fields"]),
    )
