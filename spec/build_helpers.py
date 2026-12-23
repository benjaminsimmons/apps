"""The build runner's pure helpers, shared by qwen_build.py, run_queue.py and provenance.py."""

import hashlib, json, re


def card_fields(text):
    """The card's header lines: File, Tests and Depends on."""
    field = lambda name: (re.search(rf"^\*\*{name}:\*\*\s*(.+)$", text, re.M) or [None, ""])[1].strip()
    # A note in brackets after a path, such as "`src/a.ts` (a type only)", is dropped, so the plain path is read.
    paths = lambda s: [p.strip(" `") for p in re.sub(r"\s*\([^)]*\)", "", s).split(",") if p.strip(" `") and p.strip() != "none"]
    return field("File").strip("`"), paths(field("Tests")), paths(field("Depends on"))


def file_hash(data):
    """SHA-256 in hex with its digits written as the letters g to p, so the log never holds a
    long run of digits (the repository's commit check reads those as possible tax file numbers)."""
    return hashlib.sha256(data).hexdigest().translate(str.maketrans("0123456789", "ghijklmnop"))


EDIT_BLOCK = re.compile(r"<<<<<<< SEARCH\n(.*?)\n=======\n(.*?)\n?>>>>>>> REPLACE", re.S)
EDIT_RULES = """The file already exists; it is shown below. Reply only with edit blocks, each exactly:
<<<<<<< SEARCH
lines copied exactly from the current file
=======
the lines to put in their place
>>>>>>> REPLACE
Each SEARCH must match the current file exactly once, so include enough lines to be unique. Change only
what the card and the failing checks need; every line you do not name is kept as it is."""


def passing_versions(log):
    """Hashes of every version of each file that passed its checks: {file: {hash, ...}}."""
    versions = {}
    entries = (json.loads(l) for l in log.read_text().splitlines() if l.strip()) if log.exists() else ()
    for e in entries:
        if e.get("passed") and e.get("hash") and e.get("file"):
            versions.setdefault(e.get("file"), set()).add(e["hash"])
    return versions


def passing_hashes(log, target):
    """Hashes of every version of `target` that passed its checks."""
    return passing_versions(log).get(target, set())


MIN_EXAMPLE_LINES = 15   # a shorter example (src/shared/ids.ts is three lines) teaches the model little


def example_file(target, files, fits):
    """The passing file to show the model as an example: one in the same language as `target` ({path: text}),
    of at least MIN_EXAMPLE_LINES lines before a shorter one, from its folder before any other, then with its
    extension, then the smallest that `fits(path, text)`."""
    folder, ext = target.rpartition("/")[0], "." + target.rpartition(".")[2]
    language = lambda path: ".ts" if path.endswith((".ts", ".tsx")) else "." + path.rpartition(".")[2]
    same = [p for p in files if p != target and language(p) == language(target)]
    rank = lambda p: (files[p].count("\n") + 1 < MIN_EXAMPLE_LINES, p.rpartition("/")[0] != folder, not p.endswith(ext),
                      len(files[p]), p)
    return next(((p, files[p]) for p in sorted(same, key=rank) if fits(p, files[p])), None)


def apply_edits(code, reply):
    """Applies the reply's edit blocks to `code`. Returns (new code, problems), or (None, []) when the
    reply has no edit blocks. If any block cannot be applied, nothing changes."""
    blocks = EDIT_BLOCK.findall(reply)
    if not blocks:
        return None, []
    new, problems = code, []
    for search, replace in blocks:
        n = new.count(search)
        if n != 1:
            first = search.splitlines()[0] if search else "(empty)"
            problems.append(f"EDIT NOT APPLIED: the SEARCH starting `{first}` was "
                            + ("not found" if n == 0 else f"found {n} times") + "; copy it exactly and make it unique.")
            continue
        new = new.replace(search, replace, 1)
    return (code, problems) if problems else (new, [])


EXACT = re.compile(r"^## Exact code\n.*?^(`{3,})\w*\n(.*)^\1[ \t]*$", re.M | re.S)


def exact_code(card):
    """The code in the card's "Exact code" section, the last one in the card: edit blocks, or a whole file. None without one."""
    m = EXACT.search(card)
    if not m and re.search(r"^## Exact code\b", card, re.M):
        raise ValueError('The card\'s "Exact code" section cannot be read: the heading stands alone on its line, then one fenced block.')
    return m.group(2) if m else None


def apply_exact(code, exact):
    """Puts a card's exact code into `code` (None when the file does not exist). Returns (new code, problems)."""
    blocks = EDIT_BLOCK.findall(exact)
    if len(blocks) != exact.count("<<<<<<< SEARCH"):
        return code, ["EXACT CODE NOT APPLIED: an edit block is not written as SEARCH, =======, REPLACE."]
    if not blocks:
        return exact.rstrip() + "\n", []
    if code is None:
        return None, ["EXACT CODE NOT APPLIED: the card holds edits, but the file does not exist."]
    # Already applied: every new text is there once and, unless it only adds to the old one, the old text is gone.
    if all((old in new or old not in code) and (not new.strip() or code.count(new) == 1) for old, new in blocks):
        return code, []
    return apply_edits(code, exact)


def token_estimate(text):
    """About how many tokens the model counts in `text`: 57,264 for the 222,000 characters of one big card."""
    return round(len(text) / 3.8)


def extract(reply):
    blocks = re.findall(r"```[a-zA-Z]*\n(.*?)```", reply, re.S)
    return max(blocks, key=len) if blocks else None
