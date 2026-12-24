"""Gemini, through its generateContent REST API, behind the agent contract.

The key is GEMINI_API_KEY from the environment, else GEMINI_TEST_KEY in this checkout's .env.local, else in the main
checkout's (found through git, so a worktree or a work order's checkout finds it too). It is sent in
a header, never in the address, and is scrubbed from any error, so it never reaches a Result or a log line.
"""

import json, os, pathlib, re, subprocess, sys, time, urllib.error, urllib.request

from . import contract

SCRIPTS = str(contract.ROOT / "scripts")
if SCRIPTS not in sys.path:
    sys.path.insert(0, SCRIPTS)
from save_gemini_key_to_drive import read_env_key  # noqa: E402  (the one reader of .env.local)



def app_model(root=contract.ROOT):
    """The apps' GEMINI_MODEL from src/shared/gemini.ts: the one place the model is named."""
    return re.search(r"GEMINI_MODEL = '([^']+)'", (pathlib.Path(root) / "src/shared/gemini.ts").read_text()).group(1)


MODEL = app_model()
API = "https://generativelanguage.googleapis.com/v1beta/models"
ENV_FILE = contract.ROOT / ".env.local"
NAME = "gemini"


def main_checkout_env(root):
    """The .env.local of the main checkout of the repository `root` belongs to, or None outside a repository."""
    try:
        common = subprocess.run(["git", "-C", str(root), "rev-parse", "--path-format=absolute", "--git-common-dir"],
                                capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return pathlib.Path(common.stdout.strip()).resolve().parent / ".env.local" if common.returncode == 0 else None


main_env = main_checkout_env   # the lookup gemini_key uses; tests replace it


def gemini_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for env in (pathlib.Path(ENV_FILE), main_env(contract.ROOT)):
        key = read_env_key(env) if env is not None else None
        if key:
            return key
    return None


def post(url, body, key):
    """The one HTTP call: posts the body as JSON and returns the parsed reply. Tests replace it."""
    req = urllib.request.Request(url, json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=300) as reply:
            return json.load(reply)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Gemini answered HTTP {e.code}: {e.read().decode(errors='replace')[:1000]}") from None


def reply_text(reply):
    candidates = reply.get("candidates") or [{}]
    return "".join(p.get("text", "") for p in candidates[0].get("content", {}).get("parts", []))


class Gemini:
    name = NAME

    def run(self, job):
        key = gemini_key()
        if not key:
            return contract.failed(NAME, job, "no Gemini key: set GEMINI_API_KEY, or GEMINI_TEST_KEY in .env.local")
        start = time.monotonic()
        try:
            reply = post(f"{API}/{MODEL}:generateContent",
                         {"contents": [{"parts": [{"text": contract.prompt_of(job)}]}]}, key)
        except Exception as e:  # never let the key out in an error
            return contract.failed(NAME, job, f"Gemini could not run: {e}".replace(key, "(the key)"), contract.minutes_since(start))
        text = reply_text(reply)
        tokens = reply.get("usageMetadata", {}).get("totalTokenCount", 0)
        checks = [contract.check("gemini replied", text.strip(), "" if text.strip() else json.dumps(reply)[:1000])]
        return contract.result(NAME, job, text, checks, contract.minutes_since(start), {"geminiTokens": tokens})


contract.register(NAME, Gemini)
