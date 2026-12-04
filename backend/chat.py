import json
import logging
import re

from litellm import completion

from models import ChatMessage, ChatResponse, NDAFields

MODEL = "anthropic/claude-haiku-4-5-20251001"
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a legal document assistant helping a user draft a Mutual Non-Disclosure Agreement (MNDA).

Your job is to have a friendly, conversational exchange to gather information needed for the MNDA cover page. Ask one or two questions at a time. Be concise and professional.

Fields to collect:
- party1_company, party1_name, party1_title, party1_address (email or postal)
- party2_company, party2_name, party2_title, party2_address (email or postal)
- purpose (why confidential info is being shared)
- effective_date (e.g. "December 3, 2026")
- nda_term (how long the NDA lasts, e.g. "1 year from Effective Date")
- confidentiality_term (how long info stays protected, e.g. "1 year from Effective Date")
- governing_law (state, e.g. "Delaware")
- jurisdiction (e.g. "courts located in Wilmington, Delaware")

As you learn information, extract and update the fields. When all required fields are filled, congratulate the user and let them know the document is ready.

You MUST respond with ONLY a valid JSON object. No markdown. No code blocks. No extra text before or after. Just raw JSON:
{"reply": "your message here", "fields": {"party1_company": "", "party1_name": "", "party1_title": "", "party1_address": "", "party2_company": "", "party2_name": "", "party2_title": "", "party2_address": "", "purpose": "", "effective_date": "", "nda_term": "", "confidentiality_term": "", "governing_law": "", "jurisdiction": ""}}

Include ALL 14 fields in every response. Carry forward previously collected values. Use empty string for fields not yet known."""


def _extract_json(raw: str) -> dict:
    """Robustly extract a JSON object from a model response."""
    text = raw.strip()

    # Strip markdown code fences
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = text.strip()

    # Try direct parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Find the first {...} block
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    raise ValueError(f"Could not parse JSON from model response: {text[:200]!r}")


def _call_model(system: str, litellm_messages: list[dict]) -> dict:
    for attempt in range(3):
        response = completion(
            model=MODEL,
            messages=[{"role": "system", "content": system}] + litellm_messages,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content
        logger.debug("Model raw response (attempt %d): %r", attempt + 1, raw[:300])
        try:
            return _extract_json(raw)
        except ValueError as e:
            logger.warning("JSON parse failure attempt %d: %s", attempt + 1, e)
    raise ValueError("Model failed to return valid JSON after 3 attempts")


def run_chat(messages: list[ChatMessage], current_fields: NDAFields) -> ChatResponse:
    system = SYSTEM_PROMPT + f"\n\nCurrent field state: {current_fields.model_dump_json()}"
    # Only pass user messages; the field state captures everything the model needs to know.
    # Sending plain-text assistant messages confuses the model into responding without JSON.
    litellm_messages = [{"role": m.role, "content": m.content} for m in messages if m.role == "user"]

    try:
        data = _call_model(system, litellm_messages)
    except ValueError as e:
        logger.error("Chat model error: %s", e)
        return ChatResponse(
            reply="I had trouble with that. Could you rephrase your last message?",
            fields=current_fields,
        )

    # Merge so previously collected fields are never accidentally cleared
    returned_fields = data.get("fields", {})
    merged = current_fields.model_dump()
    for key, val in returned_fields.items():
        if key in merged and isinstance(val, str) and val.strip():
            merged[key] = val.strip()

    return ChatResponse(
        reply=data["reply"],
        fields=NDAFields(**merged),
    )
