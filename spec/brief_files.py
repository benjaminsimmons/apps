"""The tests a brief gives whole: each under a heading line `### File: <path>`, its text in a fence of four backticks, so
code fences inside it fit. The runner writes them into the work order's checkout before the build. Pure apart from that.
"""

import pathlib, re

FENCE = "````"
FILE_LINE = re.compile(r"^#{2,4} File: (\S+)\s*$")
ALLOWED = re.compile(r"^(tests|e2e)/[\w./-]+\.tsx?$")   # a screen's tests are .tsx


def files_in(body):
    """[(path, text)] for each file the brief gives, in order."""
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


def write(body, folder):
    """Writes the brief's tests into the checkout; the paths written."""
    written = []
    for path, text in files_in(body):
        if allowed(path):
            target = pathlib.Path(folder) / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(text)
            written.append(path)
    return written
