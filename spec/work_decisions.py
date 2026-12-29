"""Ben's decisions on a task's documents, as the app's src/planner/decisions.ts reads them: the latest round of a
document, the latest decision on it, and whether an approval of it holds. Pure: it reads a task and changes nothing.
"""

FINGERPRINT_LENGTH = 14        # the app's fingerprint() writes 14 hex digits
DOCUMENT_TYPES = ("plan", "cards", "build review", "walkthrough", "result")   # in the order the work makes them
M32 = 0xFFFFFFFF


def imul(a, b):
    """JavaScript's Math.imul, kept unsigned: the low 32 bits of the product."""
    return (a * b) & M32


def fingerprint(body):
    """cyrb53 of the body, as the app's fingerprint() in src/planner/decisions.ts works it out (over UTF-16 code
    units, as JavaScript's charCodeAt reads them), in 14 hex digits: an approval holds only for the text approved."""
    h1, h2 = 0xDEADBEEF, 0x41C6CE57
    units = body.encode("utf-16-le")
    for i in range(0, len(units), 2):
        c = units[i] | units[i + 1] << 8
        h1 = imul(h1 ^ c, 2654435761)
        h2 = imul(h2 ^ c, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507) ^ imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507) ^ imul(h1 ^ (h1 >> 13), 3266489909)
    return format(4294967296 * (0x1FFFFF & h2) + h1, "x").rjust(FINGERPRINT_LENGTH, "0")


def fingerprint_matches(decision, body):
    """True when the decision was given to exactly this text."""
    return decision.get("fingerprint") == fingerprint(body)


def fingerprint_of(doc):
    """The document's fingerprint: of its text, or the one Planner kept when it moved a finished task's text to
    planner-finished-work.json and emptied the body, as fingerprintOf in src/planner/decisions.ts reads it."""
    return (doc.get("moved") or {}).get("fingerprint") or fingerprint(doc["body"])


def text_moved(task):
    """True when a document's text is in a file of its own beside Planner's: the task was finished, and Planner puts the
    text back once it is opened again. Until then there is no brief to work from, so the runner leaves it alone."""
    return any(d.get("body") == "" for d in work_of(task).get("documents", []))


def work_of(task):
    return task.get("work") or {}


def latest_round(task, type_):
    """The latest round of the task's documents of a type (on a tie, the last written), or None."""
    best = None
    for d in work_of(task).get("documents", []):
        if d["type"] == type_ and (best is None or d["round"] >= best["round"]):
            best = d
    return best


def document(task, type_, round_=None):
    """The document of a type on a round (the last written), or its latest round when no round is given."""
    if round_ is None:
        return latest_round(task, type_)
    docs = [d for d in work_of(task).get("documents", []) if d["type"] == type_ and d["round"] == round_]
    return docs[-1] if docs else None


def decision_on(task, doc):
    """Ben's latest decision on that round of that document (the last written), or None."""
    if doc is None:
        return None
    mine = [d for d in task.get("decisions") or [] if d["documentType"] == doc["type"] and d["round"] == doc["round"]]
    return mine[-1] if mine else None


def place(type_):
    return DOCUMENT_TYPES.index(type_) if type_ in DOCUMENT_TYPES else len(DOCUMENT_TYPES)


def counts(task, doc, approval):
    """An approval holds while it was given to this exact text, and no earlier kind of document was approved after it."""
    if approval.get("fingerprint") != fingerprint_of(doc):
        return False
    return not any(e["answer"] == "approve" and place(e["documentType"]) < place(doc["type"]) and e["at"] > approval["at"]
                   for e in task.get("decisions") or [])


def approved(task, type_):
    """True when the latest round of the type is approved and the approval holds."""
    doc = latest_round(task, type_)
    d = decision_on(task, doc)
    return d is not None and d["answer"] == "approve" and counts(task, doc, d)
