"""Refuse secrets in this repository, which is public.

With no arguments it checks what is staged for the next commit (the git pre-commit hook runs it
that way). With --all it checks every tracked file (the pull request check runs it that way).
It names the file, line and kind of secret, and never prints the secret itself.

A line that genuinely needs such text can end with the marker `secret-check: allow`.
"""
import re
import subprocess
import sys
from pathlib import PurePosixPath

ALLOW = "secret-check: allow"

PATTERNS = [
    ("Google API key", re.compile(r"AIza[0-9A-Za-z_\-]{35}|\bAQ\.[0-9A-Za-z_\-]{40,}")),
    ("Google OAuth client secret", re.compile(r"GOCSPX-[0-9A-Za-z_\-]{20,}")),
    ("GitHub token", re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("Anthropic or OpenAI key", re.compile(r"\bsk-(?:ant-|proj-)?[A-Za-z0-9_\-]{32,}")),
    # A name ending in KEY, TOKEN, SECRET or PASSWORD given a long value with no spaces.
    ("value assigned to a secret name", re.compile(
        r"(?i)[A-Za-z0-9_]*(?:key|token|secret|password)\b['\"]?\s*[:=]\s*['\"`]?[A-Za-z0-9_\-+/.]{24,}")),
]


def findings(text: str) -> list[tuple[int, str]]:
    """Each (line number, kind) found in the text; the first matching kind per line."""
    found = []
    for number, line in enumerate(text.splitlines(), start=1):
        if ALLOW in line:
            continue
        for kind, pattern in PATTERNS:
            if pattern.search(line):
                found.append((number, kind))
                break
    return found


def blocked_name(path: str) -> bool:
    """Environment files hold secrets by design, so none is committed except the example."""
    name = PurePosixPath(path).name
    return (name == ".env" or name.startswith(".env.")) and name != ".env.example"


def git(*args: str) -> str:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def file_text(path: str, staged: bool) -> str | None:
    """The staged or committed text of a file, or None when it is not text."""
    data = subprocess.run(["git", "show", f":{path}"] if staged else ["cat", "--", path],
                          capture_output=True, check=False).stdout
    if b"\0" in data:
        return None
    return data.decode("utf-8", errors="replace")


def main(argv: list[str]) -> int:
    check_all = "--all" in argv
    if check_all:
        paths = git("ls-files", "-z").split("\0")
    else:
        paths = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").split("\0")
    problems = []
    for path in filter(None, paths):
        if blocked_name(path):
            problems.append(f"{path}: an environment file; keep it out of git")
            continue
        text = file_text(path, staged=not check_all)
        if text is not None:
            problems += [f"{path}:{line}: {kind}" for line, kind in findings(text)]
    if problems:
        print("Secrets check failed. This repository is public, so these must not be committed:")
        print("\n".join("  " + p for p in problems))
        print(f"If a line is safe, end it with the comment `{ALLOW}`.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
