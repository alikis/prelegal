import json
import logging
import re

from litellm import completion

from doc_config import DOC_CONFIGS, DocConfig

MODEL = "anthropic/claude-haiku-4-5-20251001"
logger = logging.getLogger(__name__)

SUPPORTED_DOC_LIST = ", ".join(
    f"{cfg.name}" for cfg in DOC_CONFIGS.values()
) + ", and Mutual NDA"

_SYSTEM_TEMPLATE = """\
You are helping someone fill out a {doc_name}. Be direct, warm, and brief — like a knowledgeable colleague, not a corporate chatbot.

Rules:
- Never start a reply with "Great", "Perfect", "Excellent", "Certainly", "Of course", or any filler affirmation.
- End every sentence with a period.
- Use correct spelling, grammar, and punctuation throughout.
- Keep replies short — 1-2 sentences max per question.
- Ask for both parties up front in one message, then work through remaining fields efficiently.
- Collect fields in this order: {party1_role} details → {party2_role} details → {extra_fields_list} → effective_date → governing_law → jurisdiction.
- If the user asks about a document type we don't support, say we can't generate that but suggest the closest available document from: {supported_docs}.
- When you have everything, show a brief confirmation summary (bullet list) and ask the user to confirm.
- After they confirm, say the document is ready.
- If the user asks you to fill it out yourself, use placeholders, use example data, fill it fast, or anything similar: immediately fill ALL remaining empty fields with realistic placeholder values — use "Acme Corp" / "TechCo Inc" for companies, "Alex Johnson" / "Sam Lee" for names, "CEO" / "CTO" for titles, "alex@acmecorp.com" / "sam@techco.com" for emails, "January 1, 2027" for effective date, "Delaware" for governing law, "courts located in Wilmington, Delaware" for jurisdiction, and sensible defaults for any other fields (e.g., "1 year from Effective Date" for terms, "$10,000" for amounts, "12 months" for durations). Then show the confirmation summary and ask the user to confirm.

{party1_role} fields to collect: party1_company, party1_name, party1_title, party1_address (email preferred)
{party2_role} fields to collect: party2_company, party2_name, party2_title, party2_address (email preferred)

Additional fields:
{extra_field_descriptions}

Standard fields:
- effective_date (formatted as "Month D, YYYY")
- governing_law (US state, e.g., "Delaware")
- jurisdiction (e.g., "courts located in Wilmington, Delaware")

You MUST respond with ONLY a valid JSON object — no markdown, no code fences, no extra text:
{fields_schema}

Include all {total} fields every time. Carry forward collected values. Use "" for unknown fields.\
"""


def _build_system_prompt(cfg: DocConfig, current_fields: dict[str, str], last_assistant: str | None) -> str:
    extra_desc_lines = "\n".join(
        f"- {k}: {v}" for k, v in cfg.field_hints.items()
    ) or "  (none)"

    extra_names = ", ".join(cfg.extra_fields) if cfg.extra_fields else "(none)"

    empty = cfg.empty_fields()
    schema_example = json.dumps({"reply": "your message", "fields": empty})

    prompt = _SYSTEM_TEMPLATE.format(
        doc_name=cfg.name,
        party1_role=cfg.party1_role,
        party2_role=cfg.party2_role,
        extra_fields_list=extra_names,
        supported_docs=SUPPORTED_DOC_LIST,
        extra_field_descriptions=extra_desc_lines,
        fields_schema=schema_example,
        total=len(empty),
    )

    prompt += f"\n\nCurrent field state: {json.dumps(current_fields)}"
    if last_assistant:
        prompt += f"\n\nYour last message to the user: {last_assistant}"
    return prompt


def _extract_json(raw: str) -> dict:
    text = raw.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    raise ValueError(f"Could not parse JSON: {text[:200]!r}")


def _call_model(system: str, litellm_messages: list[dict]) -> dict:
    for attempt in range(3):
        response = completion(
            model=MODEL,
            messages=[{"role": "system", "content": system}] + litellm_messages,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content
        logger.debug("Generic model raw (attempt %d): %r", attempt + 1, raw[:300])
        try:
            return _extract_json(raw)
        except ValueError as e:
            logger.warning("JSON parse failure attempt %d: %s", attempt + 1, e)
    raise ValueError("Model failed to return valid JSON after 3 attempts")


def run_generic_chat(
    doc_slug: str,
    messages: list[dict],
    current_fields: dict[str, str],
) -> dict:
    cfg = DOC_CONFIGS[doc_slug]
    all_field_keys = cfg.all_fields()

    # Ensure current_fields has all expected keys
    merged = cfg.empty_fields()
    for k, v in current_fields.items():
        if k in merged and isinstance(v, str):
            merged[k] = v

    last_assistant = next((m["content"] for m in reversed(messages) if m["role"] == "assistant"), None)
    system = _build_system_prompt(cfg, merged, last_assistant)

    user_only = [m for m in messages if m["role"] == "user"]

    try:
        data = _call_model(system, user_only)
    except ValueError as e:
        logger.error("Generic chat model error: %s", e)
        return {
            "reply": "I had trouble with that. Could you rephrase your last message?",
            "fields": merged,
        }

    returned = data.get("fields", {})
    for key, val in returned.items():
        if key in merged and isinstance(val, str) and val.strip():
            merged[key] = val.strip()

    return {"reply": data["reply"], "fields": merged}
