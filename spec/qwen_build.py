"""Build one source file from its spec card with the local Qwen model, looping until its checks pass.

Usage: python3 spec/qwen_build.py spec/cards/<card>.md [--minutes 30] [--attempts 8]

No Claude model is involved: the card, the files it depends on and its tests go straight to the
local model through Ollama's chat API. For a new file the model replies with the whole file; for one
that exists it replies with edit blocks, which this script applies, so code it does not touch cannot
be lost. If the existing file is the model's own passing output and still passes the checks, it is
kept and the model is not asked at all. The script writes the file, runs the card's checks (its tests, the typecheck and lint for that file), and on failure sends
the code back with the errors. Every attempt is logged to spec/runs.jsonl with a hash of the file,
which spec/provenance.py uses to prove the file was written by the model.
"""

import argparse, fcntl, json, os, pathlib, re, signal, subprocess, sys, time, urllib.request

from build_helpers import EDIT_RULES, apply_edits, card_fields, extract, file_hash, passing_hashes

ROOT = pathlib.Path(__file__).resolve().parent.parent
OLLAMA = "http://localhost:11434/api/chat"
MODEL = "qwen3-coder:30b"
BUILDER = (ROOT / "spec" / "BUILDER.md").read_text()
LOG = ROOT / "spec" / "runs.jsonl"
MAX_ERROR_CHARS = 4000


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
                       "options": {"temperature": 0.2, "num_ctx": 65536, "num_predict": 16384}}).encode()
    req = urllib.request.Request(OLLAMA, body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as r:
        out = json.load(r)
    return out["message"]["content"], out.get("prompt_eval_count", 0), out.get("eval_count", 0)


def run(cmd, limit=180):
    """Runs a check; one that takes longer than `limit` seconds (an endless loop in the code) is stopped and fails."""
    p = subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, shell=True,
                         start_new_session=True)
    try:
        out, _ = p.communicate(timeout=limit)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        out, _ = p.communicate()
        return False, (out or "") + f"\nSTOPPED: the check ran for over {limit} seconds. The code probably has an endless loop."
    return p.returncode == 0, out


def check(target, tests):
    """Runs the card's checks. Typecheck errors are kept only for this file and its tests."""
    problems = []
    if tests:
        ok, out = run("npx vitest run " + " ".join(tests) + " 2>&1")
        if not ok:
            problems.append("TESTS FAILED:\n" + re.sub(r"\x1b\[[0-9;]*m", "", out)[-MAX_ERROR_CHARS:])
    _, out = run("npx tsc -b --pretty false 2>&1")
    mine = [l for l in out.splitlines() if l.startswith(target) or any(l.startswith(t) for t in tests)]
    if mine:
        problems.append("TYPE ERRORS:\n" + "\n".join(mine)[:MAX_ERROR_CHARS])
    ok, out = run(f"npx eslint {target} 2>&1")
    if not ok:
        problems.append("LINT ERRORS:\n" + out[-MAX_ERROR_CHARS:])
    return problems


def log_attempt(card_path, target, attempt, problems, seconds, tin, tout, code, kept=False):
    entry = {"time": time.strftime("%Y-%m-%dT%H:%M:%S"), "card": card_path.name, "file": target,
             "attempt": attempt, "passed": not problems, "seconds": seconds,
             "prompt_tokens": tin, "output_tokens": tout,
             "hash": file_hash(code.encode()) if code else None,
             "problems": [p.splitlines()[0] for p in problems]}
    if kept:
        entry["kept"] = True
    with LOG.open("a") as f:
        f.write(json.dumps(entry) + "\n")
    return entry


def main():
    a = argparse.ArgumentParser()
    a.add_argument("card")
    a.add_argument("--minutes", type=float, default=30)
    a.add_argument("--attempts", type=int, default=8)
    args = a.parse_args()
    card_path = pathlib.Path(args.card)
    card = card_path.read_text()
    target, tests, deps = card_fields(card)
    context = "".join(f"\n\n--- {d} (already written; import from it, do not change it) ---\n{(ROOT / d).read_text()}" for d in deps)
    test_text = "".join(f"\n\n--- {t} (the tests your file must pass) ---\n{(ROOT / t).read_text()}" for t in tests)
    # Only real files in tests/: a test may also quote an import line from the source it checks.
    helpers = sorted({h for t in tests for h in re.findall(r"from '\./([\w.-]+\.ts)'", (ROOT / t).read_text())
                      if (ROOT / 'tests' / h).is_file()})
    test_text += "".join(f"\n\n--- tests/{h} (made-up sample data the tests use) ---\n{(ROOT / 'tests' / h).read_text()}" for h in helpers)
    task = f"Write the file `{target}` described by this spec card.\n\n{card}{context}{test_text}"
    if tests:
        _, out = run("npx tsc -b --pretty false 2>&1")
        # When the file already exists, a test's call or assignment mismatch (TS2345, TS2322, TS2339, TS2554)
        # may be the file's fault, as when a test pins a method's parameter type, and so may a new prop the file
        # does not take yet (TS2353) or a name it does not export yet (TS2305); the model then sees it in check().
        # TS2551 and TS2561 are TS2339 and TS2353 when the compiler also suggests a similar name.
        rebuild = (ROOT / target).exists()
        own = [l for l in out.splitlines() if any(l.startswith(t) for t in tests)
               and "Cannot find module" not in l and target not in l
               and not (rebuild and re.search(r"TS(2305|2345|2322|2339|2353|2551|2554|2561)", l))
               # Before the file exists, values from it have no type, so callbacks over them read as implicit any.
               and not (not rebuild and re.search(r"TS70(06|31)", l))]
        if own:
            print("The card's tests have type errors of their own; fix them before running the model:")
            print("\n".join(own))
            return 2
    path = ROOT / target
    code = path.read_text() if path.exists() else None
    if code is not None and file_hash(code.encode()) in passing_hashes(LOG, target) and not check(target, tests):
        log_attempt(card_path, target, 0, [], 0, 0, 0, code, kept=True)
        print(f"KEPT: {target} is the model's own earlier version and passes the card's checks; the model was not asked.")
        return 0
    start, problems = time.time(), ["(not yet run)"]
    for attempt in range(1, args.attempts + 1):
        if time.time() - start > args.minutes * 60:
            break
        if code is None:
            prompt = task
        else:
            failing = ("It fails these checks. Fix it so every check passes.\n\n" + "\n\n".join(problems)
                       if attempt > 1 else "Change it to match the card and pass its tests.")
            prompt = f"{task}\n\n{EDIT_RULES}\n\n--- The current {target} ---\n```\n{code}\n```\n\n{failing}"
        t0 = time.time()
        reply, tin, tout = ask([{"role": "system", "content": BUILDER}, {"role": "user", "content": prompt}])
        edited, edit_problems = apply_edits(code, reply) if code is not None else (None, [])
        new = edited if edited is not None else extract(reply)
        if edit_problems:
            problems = edit_problems
        elif new is None:
            problems = ["Your reply had no edit blocks or code block. Reply as asked."]
        else:
            code = new.rstrip() + "\n"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(code)
            problems = check(target, tests)
        entry = log_attempt(card_path, target, attempt, problems, round(time.time() - t0), tin, tout, code)
        print(f"{card_path.name} attempt {attempt}: {'PASS' if not problems else 'fail: ' + '; '.join(entry['problems'])} ({entry['seconds']}s)", flush=True)
        if not problems:
            print(f"PASSED in {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min")
            return 0
    print(f"FAILED after {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min")
    for p in problems:
        print(p[:1500])
    return 1


if __name__ == "__main__":
    sys.exit(main())
