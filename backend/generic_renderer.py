from doc_config import DOC_CONFIGS, COMMON_FIELDS
from models import RenderedDocument

_FIELD_LABELS = {
    "party1_company": "Company",
    "party1_name": "Name",
    "party1_title": "Title",
    "party1_address": "Address / Email",
    "party2_company": "Company",
    "party2_name": "Name",
    "party2_title": "Title",
    "party2_address": "Address / Email",
    "effective_date": "Effective Date",
    "governing_law": "Governing Law",
    "jurisdiction": "Jurisdiction",
    # generic extra fields — displayed as title-cased
}


def _label(key: str) -> str:
    return _FIELD_LABELS.get(key, key.replace("_", " ").title())


def _val(v: str, placeholder: str) -> str:
    return v if v.strip() else f"*[{placeholder}]*"


def render_generic_doc(doc_slug: str, fields: dict[str, str]) -> RenderedDocument:
    cfg = DOC_CONFIGS[doc_slug]

    lines: list[str] = [
        f"# {cfg.name}",
        "",
        "## Key Terms",
        "",
        f"### {cfg.party1_role}",
        "",
        "| Field | Value |",
        "|-------|-------|",
        f"| Company | {_val(fields.get('party1_company', ''), 'not provided')} |",
        f"| Name | {_val(fields.get('party1_name', ''), 'not provided')} |",
        f"| Title | {_val(fields.get('party1_title', ''), 'not provided')} |",
        f"| Address / Email | {_val(fields.get('party1_address', ''), 'not provided')} |",
        "",
        f"### {cfg.party2_role}",
        "",
        "| Field | Value |",
        "|-------|-------|",
        f"| Company | {_val(fields.get('party2_company', ''), 'not provided')} |",
        f"| Name | {_val(fields.get('party2_name', ''), 'not provided')} |",
        f"| Title | {_val(fields.get('party2_title', ''), 'not provided')} |",
        f"| Address / Email | {_val(fields.get('party2_address', ''), 'not provided')} |",
        "",
        "### Agreement Details",
        "",
        "| Field | Value |",
        "|-------|-------|",
        f"| Effective Date | {_val(fields.get('effective_date', ''), 'not provided')} |",
        f"| Governing Law | {_val(fields.get('governing_law', ''), 'not provided')} |",
        f"| Jurisdiction | {_val(fields.get('jurisdiction', ''), 'not provided')} |",
    ]

    if cfg.extra_fields:
        lines += ["", "### Additional Terms", "", "| Field | Value |", "|-------|-------|"]
        for key in cfg.extra_fields:
            lines.append(f"| {_label(key)} | {_val(fields.get(key, ''), 'not provided')} |")

    lines += [
        "",
        "---",
        "",
        f"*These key terms are governed by the [Common Paper {cfg.name} Standard Terms](https://commonpaper.com/standards/).*",
        "",
        "> This document is a draft only and is subject to legal review before use.",
    ]

    required = [
        fields.get("party1_company"), fields.get("party1_name"),
        fields.get("party2_company"), fields.get("party2_name"),
        fields.get("effective_date"), fields.get("governing_law"),
        fields.get("jurisdiction"),
    ] + [fields.get(k) for k in cfg.extra_fields]

    is_complete = all(v and v.strip() for v in required)

    return RenderedDocument(content="\n".join(lines), is_complete=is_complete)
