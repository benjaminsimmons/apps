"""Build one source file from its spec card, looping until its checks pass.

Usage: python3 spec/qwen_build.py spec/cards/<card>.md [more cards, built together] [--minutes 30] [--attempts 3]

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

import argparse, json, os, pathlib, re, signal, subprocess, sys, tempfile, time

from build_helpers import apply_exact, card_fields, exact_code, file_hash
import qwen_loop
from qwen_model import CONTEXT, MODEL, ask  # noqa: F401  (tests and the runner read them from here)

ROOT = pathlib.Path(os.environ.get("APPS_CHECKOUT") or pathlib.Path(__file__).resolve().parent.parent).resolve()   # APPS_CHECKOUT: the work order's checkout the runner runs this against
BUILDER = (pathlib.Path(__file__).resolve().parent / "BUILDER.md").read_text()   # the script's own instructions, not the checkout's
LOG = ROOT / "spec" / "runs.jsonl"
MAX_ERROR_CHARS = 20000  # of each check's output kept; the model sees only first_failure's short part
KEPT = 3
HANDED_OFF = 4
TESTS_BROKEN = "The card's tests have type errors of their own"   # the card's fault: work_take sends it back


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
    return check_all([target], tests)


def check_all(targets, tests):
    """Runs the checks once over the files and their tests. Typecheck errors are kept only for those files and tests."""
    problems, own = [], tuple(targets) + tuple(tests)
    if tests:
        ok, out = run("npx vitest run " + " ".join(tests) + " 2>&1")
        if not ok:
            problems.append("TESTS FAILED:\n" + re.sub(r"\x1b\[[0-9;]*m", "", out)[:MAX_ERROR_CHARS])
    _, out = run("npx tsc -b --pretty false 2>&1")
    mine = [l for l in out.splitlines() if l.startswith(own)]
    if mine:
        problems.append("TYPE ERRORS:\n" + "\n".join(mine)[:MAX_ERROR_CHARS])
    ok, out = run("npx eslint " + " ".join(targets) + " 2>&1")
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


# Tries before the card goes on to the next builder: in December tries four to eight took 22% of Qwen's time for 4% of
# its passes ("Build queue: Qwen stops after three tries on a card").
ATTEMPTS = 3


def build(card_path, minutes=30, attempts=ATTEMPTS):
    """Builds the card's file. Unless that works, the file is left as it was, even when the build is stopped."""
    card_path = pathlib.Path(card_path)
    card = card_path.read_text()
    target, tests, deps = card_fields(card)
    path = ROOT / target
    before = path.read_bytes() if path.exists() else None
    code = None
    try:
        exact = exact_code(card)
        code = build_exact(card_path, target, tests, exact) if exact is not None else qwen_loop.build_with_model(
            sys.modules[__name__], card_path, card, target, tests, deps, minutes, attempts)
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


def build_cards(card_paths, minutes=30, attempts=ATTEMPTS):
    """Builds a work order's cards ("Build queue: build all of a work order's cards, then run the tests once"). Every
    card's exact code is written first, in order, then the checks run once over them all, so cards that need each other's
    files pass in one go. A failure names the cards whose files or tests it mentions, and every file is put back. Cards
    with no exact code are then built by the model one at a time, with the others' files in place."""
    cards = [pathlib.Path(c) for c in card_paths]
    if len(cards) == 1:
        return build(cards[0], minutes, attempts)
    exact, model = [], []
    for c in cards:
        text = c.read_text()
        target, tests, _ = card_fields(text)
        code = exact_code(text)
        (exact if code is not None else model).append((c, target, tests, code))
    t0, before, problems = time.time(), {}, []
    for c, target, tests, code in exact:
        path = ROOT / target
        before.setdefault(target, path.read_bytes() if path.exists() else None)
        new, fit = apply_exact(path.read_text() if path.exists() else None, code)
        if fit:
            problems.append(f"{c.name}: its exact code does not fit {target}:\n" + "\n".join(fit))
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(new)
    if exact and not problems:
        problems = check_all(list(dict.fromkeys(t for _, t, _, _ in exact)), list(dict.fromkeys(x for _, _, ts, _ in exact for x in ts)))
    seconds = round(time.time() - t0)
    if problems:
        text = "\n".join(problems)
        fault = [c.name for c, target, tests, _ in exact if c.name in text or target in text or any(t in text for t in tests)]
        for c, target, tests, _ in exact:
            log_attempt(c, target, 1, problems, seconds, 0, 0, None, by="card")   # none passed: every file is put back
        for target, old in before.items():
            path = ROOT / target
            if old is not None:
                path.write_bytes(old)
            elif path.exists():
                path.unlink()
        print("\n".join(p[:1500] for p in problems))
        print("AT FAULT: " + (", ".join(fault) or "no single card; the checks failed with all of them in place"))
        print("FAILED: the cards' exact code does not fit or does not pass together; fix the card at fault")
        return 1
    for c, target, _, _ in exact:
        log_attempt(c, target, 1, [], seconds, 0, 0, (ROOT / target).read_text(), by="card")
    if exact:
        print(f"APPLIED the exact code of {len(exact)} cards together, {seconds}s")
    for c, *_ in model:
        code = build(c, minutes, attempts)
        if code not in (0, KEPT):
            return code
    return 0


def main():
    a = argparse.ArgumentParser()
    a.add_argument("card", nargs="+")
    a.add_argument("--minutes", type=float, default=30)
    a.add_argument("--attempts", type=int, default=ATTEMPTS)
    args = a.parse_args()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))  # so a stopped build still puts the file back
    return build_cards(args.card, args.minutes, args.attempts)


if __name__ == "__main__":
    sys.exit(main())
