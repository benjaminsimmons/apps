"""Builds every spec card in spec/queue.txt with the local model, one after another, with no Claude involved.

Start it detached, so it keeps going when the Claude session that started it ends:
    python3 spec/start_queue.py

What it does, in a loop:
- Reads spec/queue.txt (one card file name per line, in build order; Claude appends to it while it runs).
- Builds the next card whose dependencies are built, with spec/qwen_build.py.
- Commits the file when the card passes, whether its exact code was applied or the model wrote it.
- Stops a build whose card or tests change while it runs, and starts it again.
- Gives a card Qwen hands off (the same first failure twice) to the next agent on the build ladder
  (spec/queue_handoff.py), and commits it when it then passes, card and all.
- Marks a card failed when it does not pass, and skips the cards that depend on it.
  A failed card is tried again automatically once its card or its tests change.
- Marks a card "kept" when the card changed but the old file still passes, so nothing was built: check that its
  tests cover the change.
- Marks a card failed when it is in spec/cards but not in spec/queue.txt, because it would never be built.
- Names a card that waits for a file no card in spec/queue.txt makes, since it would wait for ever.
- When nothing is left to build it waits and re-reads the queue, until spec/QUEUE_CLOSED exists.
- Keeps the Mac awake (caffeinate) while it runs.

State is in spec/queue_state.json; a readable summary is rewritten to spec/queue-status.txt after every card.
The last line of spec/queue-status.txt is IDLE when there is nothing to build, so a watcher can wait for it
(NOT COMPLETE when a card is missing from the queue, or a card waits for a file that no card in the queue makes).
"""

import hashlib, json, os, pathlib, signal, subprocess, sys, tempfile, time, urllib.request

import agents, queue_handoff
from agents import claude_limits
from build_helpers import card_fields
from qwen_build import HANDED_OFF, KEPT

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


def fingerprint(card_path, tests, root=ROOT):
    """Changes whenever the card or any of its tests change, so an edited card is built again."""
    h = hashlib.sha256(card_path.read_bytes())
    for t in tests:
        p = root / t
        h.update(p.read_bytes() if p.exists() else b"missing")
    return h.hexdigest()


def read_queue(spec=SPEC):
    queue = spec / QUEUE.name
    if not queue.exists():
        return []
    return [l.strip() for l in queue.read_text().splitlines() if l.strip() and not l.startswith("#")]


def load_state(spec=SPEC):
    state = spec / STATE.name
    return json.loads(state.read_text()) if state.exists() else {}


def save_state(state, spec=SPEC):
    (spec / STATE.name).write_text(json.dumps(state, indent=1) + "\n")


def git(*args):
    for _ in range(10):
        r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
        if r.returncode == 0 or "index.lock" not in r.stderr:
            return r
        time.sleep(3)
    return r


def status_lines(state, queue, missing, idle):
    names = list(dict.fromkeys(queue))
    result = lambda name: state.get(name, {}).get("result", "waiting")
    counts = {}
    for name in names:
        counts[result(name)] = counts.get(result(name), 0) + 1
    lines = [f"Updated {time.strftime('%Y-%m-%d %H:%M:%S')}", "Cards: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items()))]
    lines += [f"  {result(name):8} {name}  {state.get(name, {}).get('note', '')}".rstrip() for name in names]
    lines += [f"  failed   {name}  not in spec/queue.txt, so it is never built" for name in missing]
    stuck = any(state.get(name, {}).get("unmade") for name in names)
    return lines + ["BUILDING" if not idle else "NOT COMPLETE" if missing or stuck else "IDLE"]


def unmade(deps, file_of):
    """The files in `deps` that no card in the queue makes (`file_of` maps each card to its file)."""
    made = set(file_of.values())
    return [d for d in deps if d not in made]


def write_status(state, queue, idle, spec=SPEC):
    missing = sorted({p.name for p in (spec / "cards").glob("*.md")} - set(queue))
    (spec / STATUS.name).write_text("\n".join(status_lines(state, queue, missing, idle)) + "\n")


def outcome(code, prev, card_hash):
    """What a build's exit code means for its card: (result, note)."""
    if code == 0:
        return "passed", ""
    if code == KEPT:
        return ("passed", "tests changed, file still passes") if prev.get("card") == card_hash else ("kept", "kept old file, nothing built;")
    return "failed", ""


def built_card(result, prev, card_hash):
    """The card the file was last built from: a failed or kept card built nothing, so it is not that one."""
    return card_hash if result == "passed" else prev.get("card")


def watch(command, start, now, every=2):
    """Runs a build. Returns (exit code, output lines), or (None, lines) when `now()` stopped matching `start`,
    which means its card or tests changed, and the build was stopped."""
    with tempfile.TemporaryFile("w+") as log:
        p = subprocess.Popen(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, text=True)
        changed = False
        try:
            while p.poll() is None:
                try:
                    p.wait(timeout=every)
                except subprocess.TimeoutExpired:
                    if now() != start:
                        changed = True
                        p.terminate()
                        p.wait()
        except BaseException:  # the queue was stopped: a build left running could put an old file back later
            p.terminate()
            p.wait()
            raise
        log.seek(0)
        return None if changed else p.returncode, log.read().strip().splitlines()


BUILT = ("passed", "kept")


def build_once(card_path):
    """(exit code, output lines) of one qwen_build.py run on the card, unwatched: after a hand-off it asks no model."""
    p = subprocess.run([sys.executable, str(SPEC / "qwen_build.py"), str(card_path)], cwd=ROOT, capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr).strip().splitlines()


def passed_on(card_path, code, out):
    """A build Qwen handed off, passed to the next agent: (exit code, output lines, the agent that built it or None)."""
    if code != HANDED_OFF:
        return code, out, None
    low = claude_limits.with_limits({}, time.time()).get("claudeRunningLow", False)
    return queue_handoff.hand_on(card_path, out, get_agent=agents.get, rebuild=lambda: build_once(card_path), low=low)


def main():
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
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
                if state.get(name, {}).get("result") in BUILT and state[name].get("fingerprint") == fingerprint(p, tests):
                    built.add(target)
                    if state[name]["result"] == "passed":  # entries made before the card was recorded
                        state[name].setdefault("card", hashlib.sha256(p.read_bytes()).hexdigest())
        ran = False
        for name in queue:
            card_path = SPEC / "cards" / name
            if not card_path.exists():
                continue
            target, tests, deps = card_fields(card_path.read_text())
            fp = fingerprint(card_path, tests)
            prev = state.get(name, {})
            if prev.get("result") in BUILT and prev.get("fingerprint") == fp:
                built.add(target)
                continue
            if prev.get("result") == "failed" and prev.get("fingerprint") == fp:
                continue
            missing = [d for d in deps if d not in built]
            if missing:
                bad = [d for d in missing if any(state.get(n, {}).get("result") == "failed" and file_of.get(n) == d for n in queue)]
                orphans = unmade(missing, file_of)
                note = "needs " + ", ".join(missing) + ("; no card in spec/queue.txt makes " + ", ".join(orphans) if orphans else "")
                state[name] = {"result": "blocked" if bad else "waiting", "fingerprint": "", "card": prev.get("card"), "note": note}
                if orphans:
                    state[name]["unmade"] = orphans
                continue
            card_hash = hashlib.sha256(card_path.read_bytes()).hexdigest()
            state[name] = {"result": "building", "fingerprint": fp, "note": "", "card": prev.get("card")}
            save_state(state)
            write_status(state, queue, idle=False)
            ensure_ollama()
            t0 = time.time()
            code, out = watch([sys.executable, str(SPEC / "qwen_build.py"), str(card_path)], fp,
                              lambda: fingerprint(card_path, tests) if card_path.exists() else None)
            if code is None:
                state[name] = {"result": "waiting", "fingerprint": "", "note": "changed while it was building; starting again", "card": prev.get("card")}
            else:
                code, out, by = passed_on(card_path, code, out)
                if by:   # the agent wrote the card's exact code: the card is what it was built from now
                    fp, card_hash = fingerprint(card_path, tests), hashlib.sha256(card_path.read_bytes()).hexdigest()
                    code = 0
                result, note = outcome(code, prev, card_hash)
                last = out[-1] if out else ""
                note = f"{round((time.time() - t0) / 60, 1)} min {note} {last if result == 'failed' else ''}".strip()
                state[name] = {"result": result, "fingerprint": fp, "note": note, "card": built_card(result, prev, card_hash)}
                if result in BUILT:
                    how = f"built by {by} after Qwen handed it off" if by else \
                        "built from its card's exact code" if last.startswith("APPLIED") else \
                        "kept, it already passes its changed card or tests" if code == KEPT else "built by the local model from its card"
                    files = [target, "spec/runs.jsonl", *([str(card_path.relative_to(ROOT))] if by else [])]
                    git("add", "--", *files)
                    c = git("commit", "-m", f"{card_path.stem}: {how}", "--", *files)
                    state[name]["commit"] = c.stdout.strip().splitlines()[0] if c.returncode == 0 else c.stderr.strip()[:200]
                    built.add(target)
                else:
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
