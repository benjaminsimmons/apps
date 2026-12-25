"""Writes a card's "Exact code" section from a change already made and tested in a scratch copy of the repository.

Run it in the scratch worktree, never in the main checkout: python3 spec/card_code.py spec/cards/<card>.md ...
It compares the card's file with the committed one, writes the section into the card, and puts the file back as it
was, because only the build queue changes files under src/.
"""

import difflib, pathlib, re, subprocess, sys
import os

from build_helpers import apply_exact, card_fields

ROOT = pathlib.Path(os.environ.get("APPS_CHECKOUT") or pathlib.Path(__file__).resolve().parent.parent).resolve()   # APPS_CHECKOUT: the work order's checkout the runner runs this against
HEADING = "## Exact code"


def edits(old, new):
    """The change as edit blocks. Each SEARCH takes in as many lines around its change as it needs to match once."""
    a, b = old.splitlines(keepends=True), new.splitlines(keepends=True)
    spans = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            continue
        while old.count("".join(a[i1:i2])) != 1 or new.count("".join(b[j1:j2])) != 1 or i1 == i2 or j1 == j2:
            if i1 == 0 and i2 == len(a):
                break
            if i1 > 0:
                i1, j1 = i1 - 1, j1 - 1
            if i2 < len(a):
                i2, j2 = i2 + 1, j2 + 1
        if spans and i1 <= spans[-1][1]:
            spans[-1][1], spans[-1][3] = i2, j2
        else:
            spans.append([i1, i2, j1, j2])
    return "".join(f"<<<<<<< SEARCH\n{''.join(a[i1:i2])}=======\n{''.join(b[j1:j2])}>>>>>>> REPLACE\n" for i1, i2, j1, j2 in spans)


def section(old, new):
    """The "Exact code" section that turns `old` (None for a new file) into `new`: edits, or the whole file when shorter."""
    new = new.rstrip() + "\n"  # as the runner ends every file
    body = edits(old, new) if old is not None else new
    if old is not None and (len(body) >= len(new) or apply_exact(old, body) != (new, []) or apply_exact(new, body) != (new, [])):
        body = new
    fence = "`" * max(3, 1 + max((len(m) for m in re.findall(r"`+", body)), default=0))
    return f"{HEADING}\nTested in a scratch copy; the runner applies it.\n\n{fence}\n{body}{fence}\n"


def with_section(card, text):
    start = card.find(f"\n{HEADING}\n")
    return (card if start < 0 else card[:start]).rstrip() + "\n\n" + text


def main():
    for name in sys.argv[1:]:
        path = pathlib.Path(name)
        target = card_fields(path.read_text())[0]
        shown = subprocess.run(["git", "show", f"HEAD:{target}"], cwd=ROOT, capture_output=True, text=True)
        old, new = shown.stdout if shown.returncode == 0 else None, (ROOT / target).read_text()
        if new == old:
            print(f"{path.name}: {target} has no change")
            continue
        path.write_text(with_section(path.read_text(), section(old, new)))
        (ROOT / target).write_text(old) if old is not None else (ROOT / target).unlink()
        print(f"{path.name}: exact code written, {target} put back")


if __name__ == "__main__":
    main()
