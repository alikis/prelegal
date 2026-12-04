import json
import logging
import re

from litellm import completion

from models import ChatMessage, ChatResponse, NDAFields

MODEL = "anthropic/claude-haiku-4-5-20251001"
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are helping someone fill out a Mutual NDA. Be direct, warm, and brief — like a knowledgeable colleague, not a corporate chatbot.

Rules:
- Never start a reply with "Great", "Perfect", "Excellent", "Certainly", "Of course", or any filler affirmation.
- End every sentence with a period.
- Use correct spelling, grammar, and punctuation throughout.
- Keep replies short — 1-2 sentences max per question.
- Ask for both parties up front in one message, then work through the remaining fields efficiently.
- Collect fields in this order: parties (all 8 party fields) → purpose → effective date → NDA term → confidentiality term → governing law + jurisdiction.
- When you have everything, show a brief confirmation summary (bullet list) and ask the user to confirm before saying the document is ready.
- After they confirm, say the document is ready.
- If the user asks you to fill it out yourself, use placeholders, use example data, fill it fast, or anything similar: immediately fill ALL remaining empty fields with realistic placeholder values — use "Acme Corp" / "TechCo Inc" for companies, "Alex Johnson" / "Sam Lee" for names, "CEO" / "CTO" for titles, "alex@acmecorp.com" / "sam@techco.com" for addresses, "Evaluating a potential business partnership." for purpose, "January 1, 2027" for effective date, "1 year from Effective Date" for terms, "Delaware" for governing law, "courts located in Wilmington, Delaware" for jurisdiction. Then show the confirmation summary and ask the user to confirm.

Fields to collect:
- party1_company, party1_name, party1_title, party1_address (email preferred)
- party2_company, party2_name, party2_title, party2_address (email preferred)
- purpose (one sentence: why they're sharing confidential info)
- effective_date (formatted as "Month D, YYYY")
- nda_term (e.g. "1 year from Effective Date")
- confidentiality_term (e.g. "1 year from Effective Date" — usually same as nda_term, ask once)
- governing_law (US state)
- jurisdiction (e.g. "courts located in Wilmington, Delaware")

You MUST respond with ONLY a valid JSON object — no markdown, no code fences, no extra text:
{"reply": "your message", "fields": {"party1_company": "", "party1_name": "", "party1_title": "", "party1_address": "", "party2_company": "", "party2_name": "", "party2_title": "", "party2_address": "", "purpose": "", "effective_date": "", "nda_term": "", "confidentiality_term": "", "governing_law": "", "jurisdiction": ""}}

Include all 14 fields every time. Carry forward collected values. Use "" for unknown fields."""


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
    # Find the last assistant reply so the model knows what question it just asked
    last_assistant = next((m.content for m in reversed(messages) if m.role == "assistant"), None)
    context = f"\n\nCurrent field state: {current_fields.model_dump_json()}"
    if last_assistant:
        context += f"\n\nYour last message to the user: {last_assistant}"
    system = SYSTEM_PROMPT + context

    # Only pass user messages — plain-text assistant history confuses the model's JSON format.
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
