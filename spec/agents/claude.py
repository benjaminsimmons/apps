"""Claude Code, run headless (`claude -p <prompt>`, with the flags in `headless_args`) in the job's folder, behind the agent contract.

A step loads only what it needs: the project's own settings (not Ben's global instructions, hooks or skills), no MCP
servers, only the built-in tools a step uses, and the short house rules below. Measured 2026-12-23 on a one-line
edit: 209,852 tokens without these flags, 26,552 with them. `--bare` is not used: it signs in with an API key only,
never Ben's plan.

The executable is CLAUDE_BIN from the environment, else `claude` on PATH, else the newest version the Claude desktop
app installed under APP_VERSIONS (<version>/<build>/claude.app/Contents/MacOS/claude). The reply is a stream of events
one a line: its result line's `result` is the output, and its `usage` gives the input (cache writes included), output
and cache-read tokens apart; cost.claudeTokens is input plus output;
its rate_limit_event lines are Claude's 5-hour and weekly use, kept for the runner by claude_limits at no token cost.
"""

import json, os, pathlib, shutil, subprocess, time

from . import claude_limits, contract

APP_VERSIONS = pathlib.Path.home() / "Library/Application Support/Claude/claude-code"
APP_EXE = "claude.app/Contents/MacOS/claude"
TIMEOUT = 3600
NAME = "claude"
PERMISSION_MODE = "acceptEdits"  # Ben's decision, 2026-12-22: a headless build or fix may edit files without asking
TOOLS = "Read,Edit,Write,Glob,Grep,Bash"   # the built-in tools a build or fix uses; the rest are never loaded
# The steps that reply with a document (cards, test, review) may read and run the checks but never change a file:
# on 2026-12-23 a cards step with Edit and Write rebuilt 16 files itself, src/ included, for 6.5 million tokens.
READ_ONLY_ROLES = ("cards", "test", "review")
READ_ONLY_TOOLS = "Read,Glob,Grep,Bash"
READ_ONLY_MODE = "default"   # acceptEdits also lets shell file commands (mkdir, touch, mv) through
NO_MCP = '{"mcpServers": {}}'
# The check commands a step may run without asking, so a review can rerun them; nothing else runs in the shell.
CHECK_COMMANDS = ["Bash(npx tsc:*)", "Bash(npx eslint:*)", "Bash(npx vitest:*)", "Bash(npm run build)",
                  "Bash(python3 spec/provenance.py)"]
# A build or fix also builds its cards: the card's exact code is written and applied by these, never by hand. On
# 2026-12-23 a headless build was refused qwen_build.py ("requires approval") and could only fail provenance.
CARD_BUILD_COMMANDS = ["Bash(python3 spec/card_code.py:*)", "Bash(python3 spec/qwen_build.py:*)"]
HOUSE_RULES = ("House rules for this step: name things by what they do, in plain words. Never use numbered labels or "
               'codes as names, such as "Phase 2", "Step 4" or "F37". Spell out an abbreviation the first time you use '
               "it. Write the closing report with the headings Done, Verified, Not done and Needs your call only when "
               "the step asks for it; otherwise reply as the step asks.")


def headless_args(exe, prompt, role=None):
    """The command line for one headless run of a step: a step that replies with a document cannot edit."""
    read_only = role in READ_ONLY_ROLES
    return [exe, "-p", prompt, "--output-format", "stream-json", "--verbose",
            "--permission-mode", READ_ONLY_MODE if read_only else PERMISSION_MODE,
            "--setting-sources", "project,local", "--strict-mcp-config", "--mcp-config", NO_MCP,
            "--tools", READ_ONLY_TOOLS if read_only else TOOLS, "--allowedTools", *CHECK_COMMANDS,
            *([] if read_only else CARD_BUILD_COMMANDS),
            "--append-system-prompt", HOUSE_RULES]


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


def events_in(out):
    """The stream's events, one JSON object a line; any other line is left out."""
    events = []
    for line in (out or "").splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if isinstance(event, dict):
            events.append(event)
    return events


class Claude:
    name = NAME

    def run(self, job):
        exe = claude_bin()
        if not exe:
            return contract.failed(NAME, job, not_found())
        start = time.monotonic()
        try:
            code, out, err = call(headless_args(exe, contract.prompt_of(job), job.role), job.folder)
            events = events_in(out)
            claude_limits.record(events, claude_limits.USAGE, time.time())
            reply = next((e for e in reversed(events) if e.get("type") == "result"), None)
            if reply is None:
                raise ValueError(f"no result line in the reply: {(err or out)[-500:]}")
        except (OSError, subprocess.TimeoutExpired, ValueError) as e:
            return contract.failed(NAME, job, f"Claude could not run: {e}", contract.minutes_since(start))
        text = str(reply.get("result", ""))
        usage = {k: v for k, v in (reply.get("usage") or {}).items() if isinstance(v, int)}
        split = {"claudeInputTokens": usage.get("input_tokens", 0) + usage.get("cache_creation_input_tokens", 0),
                 "claudeOutputTokens": usage.get("output_tokens", 0), "claudeCacheReadTokens": usage.get("cache_read_input_tokens", 0)}
        tokens = split["claudeInputTokens"] + split["claudeOutputTokens"]
        ok = code == 0 and not reply.get("is_error") and text.strip()
        checks = [contract.check("claude replied", ok, "" if ok else f"exit {code}: {text or err}"[:1000])]
        return contract.result(NAME, job, text, checks, contract.minutes_since(start), {"claudeTokens": tokens, **split})



contract.register(NAME, Claude)
