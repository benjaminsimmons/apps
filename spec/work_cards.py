"""The cards a work order builds, and the files in a cards document. A cards document gives each file under a
heading line `### File: <path>`, its whole text in a fence of four backticks (so a card's own code fences fit
inside). Once Ben approves the cards, or they need no approval, the runner writes those files into the work order's
checkout: only spec cards and tests, never code under src/, which is built from the cards. Pure apart from that write.
"""

import pathlib, re

import work_decisions, work_order

FENCE = "````"
FILE_LINE = re.compile(r"^#{2,4} File: (\S+)\s*$")
ALLOWED = re.compile(r"^(spec/cards/[\w.-]+\.md|(tests|e2e)/[\w./-]+\.tsx?)$")   # a screen's tests are .tsx
FORMAT = (f"Give every file whole, each under a heading line of its own, `### File: spec/cards/<card name>.md` for a "
          f"card or `### File: tests/<name>.test.ts` (or `.test.tsx` for a screen) for its tests, then the file's text between two lines that are "
          f"just {FENCE} (four backticks), so the card's own code fences fit inside. Only spec cards and tests: every "
          f"file under src/ is built from its card.")


def cards_of(task):
    """The task's spec card names, one per line of its `specCards`."""
    return [line.strip() for line in (task.get("specCards") or "").splitlines() if line.strip()]


def card_file(name):
    return name if name.endswith(".md") else name + ".md"


def files_in(body):
    """[(path, text)] for each file the document gives, in order."""
    files, lines, i = [], (body or "").splitlines(keepends=True), 0
    while i < len(lines):
        found = FILE_LINE.match(lines[i].strip())
        start = next((j for j in range(i + 1, len(lines)) if lines[j].strip()), None) if found else None
        if start is None or lines[start].strip() != FENCE:
            i += 1
            continue
        end = next((j for j in range(start + 1, len(lines)) if lines[j].rstrip("\r\n") == FENCE), len(lines))
        files.append((found[1], "".join(lines[start + 1:end])))
        i = end + 1
    return files


def allowed(path):
    return bool(ALLOWED.match(path)) and ".." not in path.split("/")


def check(body):
    """The cards step's own check: the document gives at least one card, and no file the runner may not write."""
    files = files_in(body)
    refused = [p for p, _ in files if not allowed(p)]
    ok = not refused and any(p.startswith("spec/cards/") for p, _ in files)
    why = (f"files the runner may not write: {', '.join(refused)}" if refused else
           "" if ok else "no card given in the format: a heading line `### File: spec/cards/<name>.md`, then the card")
    return {"name": "cards document gives its files", "passed": ok, "output": why}


def approved_document(task):
    """The latest cards document, once Ben approved it or the task's cards need no approval; else None."""
    doc = work_decisions.latest_round(task, "cards")
    if doc and (work_order.approved(task, "cards") or not work_order.cards_need_approval(task)):
        return doc
    return None


def write_approved(task, folder):
    """Writes the approved cards document's files into the checkout; the paths written."""
    doc = approved_document(task)
    written = []
    for path, text in files_in(doc["body"]) if doc else []:
        if allowed(path):
            target = pathlib.Path(folder) / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(text)
            written.append(path)
    return written


def cards_to_build(task):
    """Every card the work order builds, in order: those its specCards names, then those its approved cards
    document adds."""
    doc = approved_document(task)
    added = [pathlib.Path(p).name for p, _ in files_in(doc["body"]) if p.startswith("spec/cards/") and allowed(p)] if doc else []
    return list(dict.fromkeys([card_file(n) for n in cards_of(task)] + added))
