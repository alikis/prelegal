import re
from pathlib import Path

from models import NDAFields, RenderedDocument

_here = Path(__file__).parent
TEMPLATES_DIR = _here.parent / "templates" if (_here.parent / "templates").exists() else Path("/app/templates")


def _strip_labels(text: str) -> str:
    """Remove <label>...</label> tags (content and tag)."""
    return re.sub(r"<label>[^<]*</label>", "", text)


def render_mutual_nda(fields: NDAFields) -> RenderedDocument:
    template = (TEMPLATES_DIR / "mutual-nda-coverpage.md").read_text()

    def fill(placeholder: str, value: str) -> str:
        return value if value else placeholder

    content = template
    content = content.replace(
        "[Evaluating whether to enter into a business relationship with the other party.]",
        fill("*[Purpose not yet specified]*", fields.purpose),
    )
    content = content.replace(
        "[Today's date]",
        fill("*[Effective date not yet specified]*", fields.effective_date),
    )

    nda_term_val = fill("1 year(s)", fields.nda_term)
    conf_term_val = fill("1 year(s)", fields.confidentiality_term)

    occurrences = []
    idx = 0
    while True:
        pos = content.find("[1 year(s)]", idx)
        if pos == -1:
            break
        occurrences.append(pos)
        idx = pos + 1

    if len(occurrences) >= 2:
        content = content[:occurrences[1]] + content[occurrences[1]:].replace("[1 year(s)]", conf_term_val, 1)
        content = content[:occurrences[0]] + content[occurrences[0]:].replace("[1 year(s)]", nda_term_val, 1)
    elif len(occurrences) == 1:
        content = content.replace("[1 year(s)]", nda_term_val, 1)

    content = content.replace(
        "[Fill in state]",
        fill("*[Governing law not yet specified]*", fields.governing_law),
    )
    content = content.replace(
        '[Fill in city or county and state, i.e. "courts located in New Castle, DE"]',
        fill("*[Jurisdiction not yet specified]*", fields.jurisdiction),
    )

    p1_co = fields.party1_company or " "
    p2_co = fields.party2_company or " "
    p1_name = fields.party1_name or " "
    p2_name = fields.party2_name or " "
    p1_title = fields.party1_title or " "
    p2_title = fields.party2_title or " "
    p1_addr = fields.party1_address or " "
    p2_addr = fields.party2_address or " "

    content = content.replace(
        "| Print Name | |",
        f"| Print Name | {p1_name} | {p2_name} |",
    )
    content = content.replace(
        "| Title | | |",
        f"| Title | {p1_title} | {p2_title} |",
    )
    content = content.replace(
        "| Company | | |",
        f"| Company | {p1_co} | {p2_co} |",
    )
    content = content.replace(
        "| Notice Address <label>Use either email or postal address</label> | | |",
        f"| Notice Address | {p1_addr} | {p2_addr} |",
    )

    content = _strip_labels(content)

    required = [
        fields.party1_company, fields.party1_name, fields.party2_company, fields.party2_name,
        fields.purpose, fields.effective_date, fields.governing_law, fields.jurisdiction,
    ]
    is_complete = all(required)

    return RenderedDocument(content=content, is_complete=is_complete)
