"""Keeps the build queue in step with the runner. Each card a work order builds goes into spec/queue.txt, so the
queue never reports it missing, and is recorded in spec/queue_state.json as spec/run_queue.py records a passed
build, so the queue does not build it again. The status file is rewritten by the queue's own rules: IDLE when every
card in the queue is built from its current card and tests. spec/queue_state.json is not in git, so a work order's
new checkout starts with none: a card it has no record of counts as built when its file is a version spec/runs.jsonl
shows passing, as spec/provenance.py checks.
"""

import hashlib

import run_queue
from build_helpers import card_fields, file_hash, passing_versions
from work_prompts import card_file


def record_built(folder, name):
    """Records the card as built from its current text and tests, as the queue records a passed build."""
    spec = folder / "spec"
    path = spec / "cards" / name
    state = run_queue.load_state(spec)
    state[name] = {"result": "passed", "fingerprint": run_queue.fingerprint(path, card_fields(path.read_text())[1], root=folder),
                   "note": "built by the work order runner", "card": hashlib.sha256(path.read_bytes()).hexdigest()}
    run_queue.save_state(state, spec)
    return state


def up_to_date(folder, name, entry):
    path = folder / "spec" / "cards" / name
    return path.exists() and entry.get("result") in run_queue.BUILT and \
        entry.get("fingerprint") == run_queue.fingerprint(path, card_fields(path.read_text())[1], root=folder)


def built(folder, names):
    """After a build of the cards passed: adds each one missing to spec/queue.txt, records each as built, and
    rewrites spec/queue-status.txt. A card not in spec/cards/ is left out. Returns the card files it added."""
    spec = folder / "spec"
    files = [f for f in map(card_file, names) if (spec / "cards" / f).exists()]
    if not files:
        return []
    queue = run_queue.read_queue(spec)
    added = [f for f in dict.fromkeys(files) if f not in queue]
    if added:
        with open(spec / run_queue.QUEUE.name, "a") as q:
            q.write("".join(f + "\n" for f in added))
    for f in files:
        state = record_built(folder, f)
    queue = run_queue.read_queue(spec)
    passing = passing_versions(spec / "runs.jsonl")
    for n in queue:
        if n not in state and (spec / "cards" / n).exists():
            target = folder / card_fields((spec / "cards" / n).read_text())[0]
            if target.is_file() and file_hash(target.read_bytes()) in passing.get(str(target.relative_to(folder)), ()):
                state = record_built(folder, n)
    idle = all(up_to_date(folder, n, state.get(n, {})) for n in queue)
    run_queue.write_status(state, queue, idle=idle, spec=spec)
    return added
