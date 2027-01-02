"""The standard each kind of document meets before it is offered to Ben ("Planner: document standards checked before a
document is offered"): a word limit and set headings. The limits are well above what the prompts ask for, since a
document refused is written again. src/planner/documentStandards.ts holds the same rules for a document an agent hands
in through Planner's edit tool; a test there compares it with document-standards.json."""

import json, pathlib, re

STANDARDS = json.loads((pathlib.Path(__file__).resolve().parent / "document-standards.json").read_text())
NAME = "the document keeps to its standard"
HEADING = re.compile(r"^#{1,6}\s+(.*?):?\s*$", re.M)
TEST_FILE = re.compile(r"^### File: .*", re.M | re.S)   # the tests a brief gives, which are not part of its page


def wrong(kind, body):
    """What keeps the document from being offered, in words its writer can act on; '' when nothing does."""
    rule = STANDARDS[kind]
    text = TEST_FILE.sub("", body or "") if kind == "cards" else body or ""
    words, found = len(text.split()), {h.strip().lower() for h in HEADING.findall(text)}
    missing = [h for h in rule["headings"] if h.lower() not in found]
    return "; ".join(
        ([f"it does not start with `{rule['title']}`"] if not text.lstrip().startswith(rule.get("title", "")) else [])
        + ([f"no heading {', '.join(f'`## {h}`' for h in missing)}"] if missing else [])
        + ([f"{words} words, and a {rule['name']} has at most {rule['words']}"] if words > rule["words"] else []))
