"""Settles a merge conflict that is only in the cards' "Exact code" sections ("Build queue: the runner settles a
conflict that is only in the cards' Exact code sections").

That section holds only a card's latest change and every build replaces it, so two builds that change the same page
always conflict there, even when the page itself merges cleanly. The card then keeps both sides' rules, and its section
is written again as what the work branch adds to integration's page: the cards are rebuilt, as any card is, and
the release runs every check after it. Anything else that conflicts is a real clash and is left for a person.
"""

import pathlib, subprocess, sys, tempfile

import work_queue
from build_helpers import card_fields
from card_code import HEADING

SPEC = pathlib.Path(__file__).resolve().parent
KEPT = 3   # qwen_build's exit code for a file that already is what the card builds


def halves(card):
    """The card's rules, and its Exact code section ('' when it has none)."""
    at = card.find(f"\n{HEADING}\n")
    return (card, "") if at < 0 else (card[:at], card[at:])


def merged_rules(ours, base, theirs):
    """Both sides' rules merged as git would, or None when they clash."""
    with tempfile.TemporaryDirectory() as d:
        files = []
        for name, text in (("ours", ours), ("base", base), ("theirs", theirs)):
            files.append(pathlib.Path(d) / name)
            files[-1].write_text(text.rstrip("\n") + "\n")
        done = subprocess.run(["git", "merge-file", "-p", *map(str, files)], capture_output=True, text=True)
        return done.stdout.rstrip("\n") + "\n" if done.returncode == 0 else None


def settled_card(checkout, path, run):
    """The conflicted card with both sides' rules and integration's Exact code section, or None when its rules clash."""
    sides = [run(["git", "show", f":{stage}:{path}"], checkout) for stage in (2, 1, 3)]   # ours, base, theirs
    if any(code != 0 for code, _ in sides):
        return None
    (ours, _), (base, _), (theirs, section) = (halves(text) for _, text in sides)
    rules = merged_rules(ours, base, theirs)
    return None if rules is None else rules + section


def settle_cards(checkout, conflicts, base, run, said):
    """Finishes a merge whose `conflicts` are all cards, and rebuilds them. False when one is a real clash (the merge is
    left as it was, for the caller to abort) or a rebuild fails (the branch is put back to before the merge)."""
    checkout = pathlib.Path(checkout)
    if not conflicts or not all(c.startswith("spec/cards/") and c.endswith(".md") for c in conflicts):
        return False
    texts = {c: settled_card(checkout, c, run) for c in conflicts}
    if None in texts.values():
        return False
    targets = {c: card_fields(text)[0] for c, text in texts.items()}
    if not all(t and (checkout / t).is_file() and run(["git", "cat-file", "-e", f"{base}:{t}"], checkout)[0] == 0 for t in targets.values()):
        return False
    pages = {t: (checkout / t).read_bytes() for t in targets.values()}   # merged cleanly, both sides' work in them
    start = run(["git", "rev-parse", "HEAD"], checkout)[1].strip()
    for c, text in texts.items():
        (checkout / c).write_text(text)
    # The merge is committed with integration's pages, so card_code can write what this branch adds to them.
    ok = all(run(argv, checkout)[0] == 0 for argv in (["git", "checkout", base, "--", *pages], ["git", "add", "--", *conflicts, *pages],
                                                      ["git", "commit", "--no-edit", "-q"]))
    out = "the merge could not be committed"
    if ok:
        ok, out = rebuild(checkout, conflicts, targets, pages, run)
    if not ok:
        run(["git", "reset", "--hard", "-q", start], checkout)
        said.append(f"settle the cards' Exact code failed: {out.strip()[-600:]}")
        return False
    said.append(f"kept both builds' work in {', '.join(pages)}: only the cards' Exact code sections conflicted, so they were rebuilt")
    return True


def rebuild(checkout, cards, targets, pages, run):
    """Writes each card's section from its merged page and builds the cards: (whether it worked, the output)."""
    changed = [c for c in cards if (checkout / targets[c]).read_bytes() != pages[targets[c]]]
    for target, page in pages.items():
        (checkout / target).write_bytes(page)
    script = lambda name: ["env", f"APPS_CHECKOUT={checkout}", sys.executable, str(SPEC / name), *(str(checkout / c) for c in changed)]
    if changed:
        code, out = run(script("card_code.py"), checkout)
        if code == 0:
            code, out = run(script("qwen_build.py"), checkout)
        if code not in (0, KEPT):
            return False, out
        if any((checkout / t).read_bytes().rstrip() != p.rstrip() for t, p in pages.items()):
            return False, "a rebuilt page is not the merged one"
    work_queue.built(checkout, [pathlib.Path(c).name for c in cards])
    for argv in (["git", "add", "--", "spec", *pages], ["git", "diff", "--cached", "--quiet"]):
        code, out = run(argv, checkout)
    if code == 0:
        return True, ""   # integration's pages held this branch's work already
    code, out = run(["git", "commit", "-q", "-m", "The cards both builds changed, rebuilt on the latest integration"], checkout)
    return code == 0, out
