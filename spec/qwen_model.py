"""The local model, Qwen through Ollama's chat API, for spec/qwen_build.py: one worktree's queue at a time."""

import fcntl, json, pathlib, subprocess, urllib.request
import os

ROOT = pathlib.Path(os.environ.get("APPS_CHECKOUT") or pathlib.Path(__file__).resolve().parent.parent).resolve()   # APPS_CHECKOUT: the work order's checkout the runner runs this against
OLLAMA = "http://localhost:11434/api/chat"
MODEL = "qwen3-coder:30b"
CONTEXT = 65536  # tokens the model holds: the prompt and its reply together
REPLY_ROOM = 6000

def model_lock_path():
    """One lock file for every worktree of this repository, in git's shared folder."""
    common = subprocess.run(["git", "rev-parse", "--git-common-dir"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    return (ROOT / common).resolve() / "qwen-model.lock"


def ask(messages):
    """Asks Qwen. Only one worktree's queue talks to the model at a time: the Mac has room for one copy of it."""
    with open(model_lock_path(), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        return ask_unlocked(messages)


def ask_unlocked(messages):
    body = json.dumps({"model": MODEL, "messages": messages, "stream": False,
                       "options": {"temperature": 0.2, "num_ctx": CONTEXT, "num_predict": 16384}}).encode()
    req = urllib.request.Request(OLLAMA, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as r:
        out = json.load(r)
    return out["message"]["content"], out.get("prompt_eval_count", 0), out.get("eval_count", 0)
