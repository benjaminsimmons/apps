"""Claude Code, run headless (`claude -p <prompt> --output-format json --permission-mode acceptEdits`) in the job's folder, behind the agent contract.

The executable is CLAUDE_BIN from the environment, else `claude` on PATH, else the newest version the Claude desktop
app installed under APP_VERSIONS (<version>/<build>/claude.app/Contents/MacOS/claude). The reply's `result` is the
output and every token count in its `usage` goes into cost.claudeTokens.
"""

import json, os, pathlib, shutil, subprocess, time

from . import contract

APP_VERSIONS = pathlib.Path.home() / "Library/Application Support/Claude/claude-code"
APP_EXE = "claude.app/Contents/MacOS/claude"
TIMEOUT = 3600
NAME = "claude"
PERMISSION_MODE = "acceptEdits"  # Ben's decision, 2026-12-22: a headless build or fix may edit files without asking


def version_key(folder):
    """2.1.354 as (2, 1, 354), so versions compare as numbers; None for a folder that is not a version."""
    parts = folder.name.split(".")
    return tuple(int(p) for p in parts) if all(p.isdigit() for p in parts) else None


def find_claude():
    """The executable to run, or None when it is in none of the three places."""
    if os.environ.get("CLAUDE_BIN"):
        return os.environ["CLAUDE_BIN"]
    on_path = shutil.which("claude")
    if on_path:
        return on_path
    base = pathlib.Path(APP_VERSIONS)
    found = [(version_key(base / exe.relative_to(base).parts[0]), str(exe)) for exe in base.glob(f"*/*/{APP_EXE}")]
    found = [f for f in found if f[0] is not None]
    return max(found)[1] if found else None


claude_bin = find_claude  # the lookup a run uses; tests replace it


def not_found():
    return ("Claude Code was not found: set CLAUDE_BIN, put `claude` on PATH, or install the Claude desktop app, "
            f"which keeps it under {APP_VERSIONS}/<version>/<build>/{APP_EXE}")


def call(args, cwd):
    """The one process call: returns (exit code, stdout, stderr). Tests replace it."""
    p = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=TIMEOUT)
    return p.returncode, p.stdout, p.stderr


class Claude:
    name = NAME

    def run(self, job):
        exe = claude_bin()
        if not exe:
            return contract.failed(NAME, job, not_found())
        start = time.monotonic()
        try:
            code, out, err = call([exe, "-p", contract.prompt_of(job), "--output-format", "json", "--permission-mode", PERMISSION_MODE], job.folder)
            reply = json.loads(out)
            if not isinstance(reply, dict):
                raise ValueError(f"the reply is JSON but not an object: {out[:200]}")
        except (OSError, subprocess.TimeoutExpired, ValueError) as e:
            return contract.failed(NAME, job, f"Claude could not run: {e}", contract.minutes_since(start))
        text = str(reply.get("result", ""))
        tokens = sum(v for k, v in (reply.get("usage") or {}).items() if k.endswith("_tokens") and isinstance(v, int))
        ok = code == 0 and not reply.get("is_error") and text.strip()
        checks = [contract.check("claude replied", ok, "" if ok else f"exit {code}: {text or err}"[:1000])]
        return contract.result(NAME, job, text, checks, contract.minutes_since(start), {"claudeTokens": tokens})



contract.register(NAME, Claude)
