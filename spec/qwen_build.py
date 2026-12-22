"""Build one source file from its spec card, looping until its checks pass.

Usage: python3 spec/qwen_build.py spec/cards/<card>.md [--minutes 30] [--attempts 8]

A card with an "Exact code" section holds edits, or a whole file, that were tested before it was queued: this
script applies them and runs the checks, and no model is asked. Any other card goes to the local model through
Ollama's chat API, with its tests and what the files it depends on export. For a new file the model replies with
the whole file; for one that exists it replies with edit blocks, so code it does not touch cannot be lost. If the
existing file is an earlier passing build and still passes the checks, it is kept and the model is not asked.

The prompt also holds one example: the smallest file of the same kind, nearest the target, whose current version
passed its checks. After each version the card's checks run (its tests, the typecheck and lint for that file), and
on failure the model gets the code back with only the first failure (failure_message.py). From the third
attempt it gets the full code of the files it depends on. The build stops early when it cannot pass: the prompt does
not fit the model, or it was cut off. When the same first failure comes back on two attempts, the build hands off,
so a runner can give the fix to another agent. A build that fails, hands off or is stopped leaves the file as it was.

Every attempt is logged to spec/runs.jsonl with a hash of the file, which spec/provenance.py uses to prove that
each file came from its card. Exit codes: 0 built, 1 failed, 2 the card's tests have type errors, 3 file kept,
4 handed off (the same first failure twice).
"""

import argparse, fcntl, json, os, pathlib, re, signal, subprocess, sys, tempfile, time, urllib.request

from build_helpers import (EDIT_RULES, apply_edits, apply_exact, card_fields, exact_code, example_file, extract,
                           file_hash, passing_hashes, passing_versions, token_estimate)
from failure_message import first_failure

ROOT = pathlib.Path(__file__).resolve().parent.parent
OLLAMA = "http://localhost:11434/api/chat"
MODEL = "qwen3-coder:30b"
BUILDER = (ROOT / "spec" / "BUILDER.md").read_text()
LOG = ROOT / "spec" / "runs.jsonl"
MAX_ERROR_CHARS = 20000  # of each check's output kept; the model sees only first_failure's short part
CONTEXT = 65536  # tokens the model holds: the prompt and its reply together
REPLY_ROOM = 6000
KEPT = 3
HANDED_OFF = 4
TESTS_BROKEN = "The card's tests have type errors of their own"   # the card's fault: work_take sends it back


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
    except BaseException:  # the build was stopped: take the check down with it
        os.killpg(p.pid, signal.SIGKILL)
        raise
    return p.returncode == 0, out


def check(target, tests):
    """Runs the card's checks. Typecheck errors are kept only for this file and its tests."""
    problems = []
    if tests:
        ok, out = run("npx vitest run " + " ".join(tests) + " 2>&1")
        if not ok:
            problems.append("TESTS FAILED:\n" + re.sub(r"\x1b\[[0-9;]*m", "", out)[:MAX_ERROR_CHARS])
    _, out = run("npx tsc -b --pretty false 2>&1")
    mine = [l for l in out.splitlines() if l.startswith(target) or any(l.startswith(t) for t in tests)]
    if mine:
        problems.append("TYPE ERRORS:\n" + "\n".join(mine)[:MAX_ERROR_CHARS])
    ok, out = run(f"npx eslint {target} 2>&1")
    if not ok:
        problems.append("LINT ERRORS:\n" + out[:MAX_ERROR_CHARS])
    return problems


def log_attempt(card_path, target, attempt, problems, seconds, tin, tout, code, kept=False, by="model", handed_off=False):
    entry = {"time": time.strftime("%Y-%m-%dT%H:%M:%S"), "card": card_path.name, "file": target,
             "attempt": attempt, "passed": not problems, "seconds": seconds,
             "prompt_tokens": tin, "output_tokens": tout,
             "hash": file_hash(code.encode()) if code else None,
             "problems": [p.splitlines()[0] for p in problems]}
    if by != "model":
        entry["by"] = by
    if kept:
        entry["kept"] = True
    if handed_off:
        entry["handed_off"] = True
    with LOG.open("a") as f:
        f.write(json.dumps(entry) + "\n")
    return entry


def exports_of(deps):
    """What each TypeScript file exports (names, types and comments, no bodies), as the compiler writes it."""
    with tempfile.TemporaryDirectory() as out:
        run(f"npx tsc -p tsconfig.json --noEmit false --declaration --emitDeclarationOnly --outDir {out} 2>&1")
        found = {d: (pathlib.Path(out) / d).with_suffix(".d.ts") for d in deps}
        return {d: f.read_text() for d, f in found.items() if f.exists()}


def own_type_errors(target, tests):
    """Type errors that are the tests' own fault, not the file's."""
    _, out = run("npx tsc -b --pretty false 2>&1")
    # When the file already exists, a test's call or assignment mismatch (TS2345, TS2322, TS2339, TS2554)
    # may be the file's fault, as when a test pins a method's parameter type, and so may a new prop the file
    # does not take yet (TS2353) or a name it does not export yet (TS2305); the model then sees it in check().
    # TS2551 and TS2561 are TS2339 and TS2353 when the compiler also suggests a similar name.
    rebuild = (ROOT / target).exists()
    return [l for l in out.splitlines() if any(l.startswith(t) for t in tests)
            and "Cannot find module" not in l and target not in l
            and not (rebuild and re.search(r"TS(2305|2345|2322|2339|2353|2551|2554|2561)", l))
            # Before the file exists, values from it have no type, so callbacks over them read as implicit any.
            and not (not rebuild and re.search(r"TS70(06|31)", l))]


def task_text(card, target, tests, deps, exports, example=None):
    """The card with everything it needs: its dependencies (their exports where given, else in full), its tests,
    and an example (path, text) of a passing file of the same kind, when there is one."""
    context = "".join(f"\n\n--- {d} (already written{'; only what it exports is shown' if d in exports else ''}; import from it, "
                      f"do not change it) ---\n{exports.get(d) or (ROOT / d).read_text()}" for d in deps)
    test_text = "".join(f"\n\n--- {t} (the tests your file must pass) ---\n{(ROOT / t).read_text()}" for t in tests)
    # Only real files in tests/: a test may also quote an import line from the source it checks.
    helpers = sorted({h for t in tests for h in re.findall(r"from '\./([\w.-]+\.ts)'", (ROOT / t).read_text())
                      if (ROOT / "tests" / h).is_file()})
    test_text += "".join(f"\n\n--- tests/{h} (made-up sample data the tests use) ---\n{(ROOT / 'tests' / h).read_text()}" for h in helpers)
    if example:
        test_text += (f"\n\n--- {example[0]} (an example of a file of this kind that passes its checks: follow its style, "
                      f"do not copy it) ---\n{example[1]}")
    return f"Write the file `{target}` described by this spec card.\n\n{card}{context}{test_text}"


def passing_files(skip):
    """Every file whose current version passed its checks, by runs.jsonl, apart from those in `skip`: {path: text}."""
    found = {}
    for f, hashes in passing_versions(LOG).items():
        p = ROOT / f
        if f not in skip and p.is_file() and file_hash(data := p.read_bytes()) in hashes:
            found[f] = data.decode(errors="replace")
    return found


def build(card_path, minutes=30, attempts=8):
    """Builds the card's file. Unless that works, the file is left as it was, even when the build is stopped."""
    card_path = pathlib.Path(card_path)
    card = card_path.read_text()
    target, tests, deps = card_fields(card)
    path = ROOT / target
    before = path.read_bytes() if path.exists() else None
    code = None
    try:
        exact = exact_code(card)
        code = build_exact(card_path, target, tests, exact) if exact is not None else build_with_model(
            card_path, card, target, tests, deps, minutes, attempts)
        return code
    finally:
        if code != 0:
            if before is not None:
                path.write_bytes(before)
            elif path.exists():
                path.unlink()


def build_exact(card_path, target, tests, exact):
    t0, path = time.time(), ROOT / target
    old = path.read_text() if path.exists() else None
    new, problems = apply_exact(old, exact)
    if not problems:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(new)
        problems = check(target, tests)
    log_attempt(card_path, target, 1, problems, round(time.time() - t0), 0, 0, new, by="card")
    if problems:
        print("\n".join(p[:1500] for p in problems))
        print("FAILED: the card's exact code does not fit the file or does not pass; fix the card")
        return 1
    print(f"APPLIED the card's exact code, {round(time.time() - t0)}s")
    return 0


def build_with_model(card_path, card, target, tests, deps, minutes, attempts):
    own = own_type_errors(target, tests) if tests else []
    if own:
        print(f"{TESTS_BROKEN}; fix them before running the model:")
        print("\n".join(own))
        return 2
    path = ROOT / target
    code = path.read_text() if path.exists() else None
    if code is not None and file_hash(code.encode()) in passing_hashes(LOG, target) and not check(target, tests):
        log_attempt(card_path, target, 0, [], 0, 0, 0, code, kept=True)
        print(f"KEPT: {target} is an earlier build and passes the card's checks; the model was not asked.")
        return KEPT
    # A stylesheet needs the markup of the files it styles, so it always gets them in full.
    exports = exports_of(deps) if deps and target.endswith((".ts", ".tsx")) else {}
    fits = lambda text: token_estimate(BUILDER + text) + REPLY_ROOM <= CONTEXT
    example = example_file(target, passing_files({target, *tests, *deps}),
                           lambda p, text: fits(task_text(card, target, tests, deps, exports, (p, text))))
    start, problems, seen, stop = time.time(), ["(not yet run)"], {}, None
    attempt = 0
    while attempt < attempts and time.time() - start < minutes * 60:
        attempt += 1
        failing = ("It fails its checks. Here is the first failure: fix it first.\n\n" + first_failure(problems)[0]
                   if attempt > 1 else "Change it to match the card and pass its tests.")
        ending = "" if code is None else f"\n\n{EDIT_RULES}\n\n--- The current {target} ---\n```\n{code}\n```\n\n{failing}"
        # Full code of the dependencies from the third attempt, if it fits; the example only where it fits.
        shapes = ([{}] if exports and attempt > 2 else []) + [exports]
        options = [task_text(card, target, tests, deps, e, x) + ending for e in shapes for x in (example, None)]
        prompt = next((p for p in options if fits(p)), options[-1])
        size = token_estimate(BUILDER + prompt)
        if not fits(prompt):
            stop = f"the prompt is too big for the model: about {size} tokens and {REPLY_ROOM} for the reply, and it holds {CONTEXT}"
            break
        t0 = time.time()
        reply, tin, tout = ask([{"role": "system", "content": BUILDER}, {"role": "user", "content": prompt}])
        edited, edit_problems = apply_edits(code, reply) if code is not None else (None, [])
        new = edited if edited is not None else extract(reply)
        repeated = None
        if edit_problems:
            problems = edit_problems
        elif new is None:
            problems = ["Your reply had no edit blocks or code block. Reply as asked."]
        else:
            code = new.rstrip() + "\n"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(code)
            problems = check(target, tests)
            if problems:
                key = first_failure(problems)[1]
                repeated = seen.get(key)
                seen.setdefault(key, attempt)
        entry = log_attempt(card_path, target, attempt, problems, round(time.time() - t0), tin, tout, code,
                            handed_off=repeated is not None)
        print(f"{card_path.name} attempt {attempt}: {'PASS' if not problems else 'fail: ' + '; '.join(entry['problems'])} ({entry['seconds']}s)", flush=True)
        if not problems:
            print(f"PASSED in {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min")
            return 0
        if repeated is not None:
            for p in problems:  # in full, for the agent the build is handed to
                print(p[:1500])
            print(f"HANDED OFF: {key} (the first failure on attempts {repeated} and {attempt})")
            return HANDED_OFF
        if tin < size * 0.7:
            stop = f"the model read only {tin} of about {size} tokens, so the prompt was cut off"
            break
    for p in problems:
        print(p[:1500])
    print(f"FAILED after {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min" + (f"; stopped: {stop}" if stop else ""))
    return 1


def main():
    a = argparse.ArgumentParser()
    a.add_argument("card")
    a.add_argument("--minutes", type=float, default=30)
    a.add_argument("--attempts", type=int, default=8)
    args = a.parse_args()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))  # so a stopped build still puts the file back
    return build(args.card, args.minutes, args.attempts)


if __name__ == "__main__":
    sys.exit(main())
