"""Builds every spec card in spec/queue.txt with the local model, one after another, with no Claude involved.

Start it detached, so it keeps going when the Claude session that started it ends:
    python3 spec/start_queue.py

What it does, in a loop:
- Reads spec/queue.txt (one card file name per line, in build order; Claude appends to it while it runs).
- Builds the next card whose dependencies are built, with spec/qwen_build.py.
- Commits the file the model wrote when the card passes.
- Marks a card failed when it does not pass, and skips the cards that depend on it.
  A failed card is tried again automatically once its card or its tests change.
- When nothing is left to build it waits and re-reads the queue, until spec/QUEUE_CLOSED exists.
- Keeps the Mac awake (caffeinate) while it runs.

State is in spec/queue_state.json; a readable summary is rewritten to spec/queue-status.txt after every card.
The last line of spec/queue-status.txt is IDLE when there is nothing to build, so a watcher can wait for it.
"""

import hashlib, json, os, pathlib, re, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SPEC = ROOT / "spec"
QUEUE = SPEC / "queue.txt"
STATE = SPEC / "queue_state.json"
STATUS = SPEC / "queue-status.txt"
CLOSED = SPEC / "QUEUE_CLOSED"
OLLAMA = "http://localhost:11434"


def ollama_up():
    try:
        urllib.request.urlopen(OLLAMA + "/api/version", timeout=2)
        return True
    except OSError:
        return False


def ensure_ollama():
    if ollama_up():
        return
    env = dict(os.environ, OLLAMA_CONTEXT_LENGTH="65536", OLLAMA_FLASH_ATTENTION="1", OLLAMA_KV_CACHE_TYPE="q8_0")
    log = open(os.path.expanduser("~/.ollama/serve.log"), "a")
    subprocess.Popen(["ollama", "serve"], env=env, stdout=log, stderr=log, start_new_session=True)
    for _ in range(60):
        if ollama_up():
            return
        time.sleep(1)


def card_fields(text):
    field = lambda name: (re.search(rf"^\*\*{name}:\*\*\s*(.+)$", text, re.M) or [None, ""])[1].strip()
    paths = lambda s: [p.strip(" `") for p in s.split(",") if p.strip(" `") and p.strip() != "none"]
    return field("File").strip("`"), paths(field("Tests")), paths(field("Depends on"))


def fingerprint(card_path, tests):
    """Changes whenever the card or any of its tests change, so an edited card is built again."""
    h = hashlib.sha256(card_path.read_bytes())
    for t in tests:
        p = ROOT / t
        h.update(p.read_bytes() if p.exists() else b"missing")
    return h.hexdigest()


def read_queue():
    if not QUEUE.exists():
        return []
    return [l.strip() for l in QUEUE.read_text().splitlines() if l.strip() and not l.startswith("#")]


def load_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def save_state(state):
    STATE.write_text(json.dumps(state, indent=1) + "\n")


def git(*args):
    for _ in range(10):
        r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
        if r.returncode == 0 or "index.lock" not in r.stderr:
            return r
        time.sleep(3)
    return r


def write_status(state, queue, idle):
    counts = {}
    for name in queue:
        counts[state.get(name, {}).get("result", "waiting")] = counts.get(state.get(name, {}).get("result", "waiting"), 0) + 1
    lines = [f"Updated {time.strftime('%Y-%m-%d %H:%M:%S')}",
             "Cards: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items()))]
    for name in queue:
        s = state.get(name, {})
        lines.append(f"  {s.get('result', 'waiting'):8} {name}  {s.get('note', '')}".rstrip())
    lines.append("IDLE" if idle else "BUILDING")
    STATUS.write_text("\n".join(lines) + "\n")


def main():
    subprocess.Popen(["caffeinate", "-i", "-w", str(os.getpid())])
    ensure_ollama()
    while True:
        queue = read_queue()
        state = load_state()
        file_of, built = {}, set()
        for name in queue:
            p = SPEC / "cards" / name
            if p.exists():
                file_of[name] = card_fields(p.read_text())[0]
        # Everything already passed counts as built, wherever it sits in the queue list.
        for name in queue:
            p = SPEC / "cards" / name
            if p.exists():
                target, tests, _ = card_fields(p.read_text())
                if state.get(name, {}).get("result") == "passed" and state[name].get("fingerprint") == fingerprint(p, tests):
                    built.add(target)
        ran = False
        for name in queue:
            card_path = SPEC / "cards" / name
            if not card_path.exists():
                continue
            target, tests, deps = card_fields(card_path.read_text())
            fp = fingerprint(card_path, tests)
            prev = state.get(name, {})
            if prev.get("result") == "passed" and prev.get("fingerprint") == fp:
                built.add(target)
                continue
            if prev.get("result") == "failed" and prev.get("fingerprint") == fp:
                continue
            missing = [d for d in deps if d not in built]
            if missing:
                bad = [d for d in missing if any(state.get(n, {}).get("result") == "failed" and file_of.get(n) == d for n in queue)]
                state[name] = {"result": "blocked" if bad else "waiting", "fingerprint": "",
                               "note": ("needs " + ", ".join(missing))}
                continue
            state[name] = {"result": "building", "fingerprint": fp, "note": ""}
            save_state(state)
            write_status(state, queue, idle=False)
            ensure_ollama()
            t0 = time.time()
            r = subprocess.run([sys.executable, str(SPEC / "qwen_build.py"), str(card_path)], cwd=ROOT,
                               capture_output=True, text=True)
            out = (r.stdout + r.stderr).strip().splitlines()
            minutes = round((time.time() - t0) / 60, 1)
            if r.returncode == 0:
                git("add", "--", target, "spec/runs.jsonl")
                title = card_path.stem
                c = git("commit", "-m", f"{title}: built by the local model from its card", "--", target, "spec/runs.jsonl")
                state[name] = {"result": "passed", "fingerprint": fp, "note": f"{minutes} min",
                               "commit": c.stdout.strip().splitlines()[0] if c.returncode == 0 else c.stderr.strip()[:200]}
                built.add(target)
            else:
                state[name] = {"result": "failed", "fingerprint": fp, "note": f"{minutes} min; " + (out[-1] if out else "")}
                (SPEC / "failures").mkdir(exist_ok=True)
                (SPEC / "failures" / (card_path.stem + ".txt")).write_text("\n".join(out[-120:]) + "\n")
            save_state(state)
            write_status(state, queue, idle=False)
            ran = True
            break  # re-read the queue after every card, so new and edited cards are picked up in order
        if not ran:
            save_state(state)
            write_status(state, queue, idle=True)
            if CLOSED.exists():
                return 0
            time.sleep(20)


if __name__ == "__main__":
    sys.exit(main())
