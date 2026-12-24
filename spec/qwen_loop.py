"""The model's loop for spec/qwen_build.py: ask, apply the reply, run the card's checks, and stop, hand off or go on."""

import time

from build_helpers import EDIT_RULES, apply_edits, example_file, extract, file_hash, passing_hashes, token_estimate
from failure_message import first_failure
from qwen_model import CONTEXT, REPLY_ROOM
from qwen_prompt import passing_files, task_text


def build_with_model(q, card_path, card, target, tests, deps, minutes, attempts):
    """The model's attempts at the card's file. `q` is spec/qwen_build.py, whose checks, logging and paths it uses."""
    own = q.own_type_errors(target, tests) if tests else []
    if own:
        print(f"{q.TESTS_BROKEN}; fix them before running the model:")
        print("\n".join(own))
        return 2
    path = q.ROOT / target
    code = path.read_text() if path.exists() else None
    if code is not None and file_hash(code.encode()) in passing_hashes(q.LOG, target) and not q.check(target, tests):
        q.log_attempt(card_path, target, 0, [], 0, 0, 0, code, kept=True)
        print(f"q.KEPT: {target} is an earlier build and passes the card's checks; the model was not asked.")
        return q.KEPT
    # A stylesheet needs the markup of the files it styles, so it always gets them in full.
    exports = q.exports_of(deps) if deps and target.endswith((".ts", ".tsx")) else {}
    fits = lambda text: token_estimate(q.BUILDER + text) + REPLY_ROOM <= CONTEXT
    example = example_file(target, passing_files(q.ROOT, q.LOG, {target, *tests, *deps}),
                           lambda p, text: fits(task_text(q.ROOT, card, target, tests, deps, exports, (p, text))))
    start, problems, seen, stop = time.time(), ["(not yet run)"], {}, None
    attempt = 0
    while attempt < attempts and time.time() - start < minutes * 60:
        attempt += 1
        failing = ("It fails its checks. Here is the first failure: fix it first.\n\n" + first_failure(problems)[0]
                   if attempt > 1 else "Change it to match the card and pass its tests.")
        ending = "" if code is None else f"\n\n{EDIT_RULES}\n\n--- The current {target} ---\n```\n{code}\n```\n\n{failing}"
        # Full code of the dependencies from the third attempt, if it fits; the example only where it fits.
        shapes = ([{}] if exports and attempt > 2 else []) + [exports]
        options = [task_text(q.ROOT, card, target, tests, deps, e, x) + ending for e in shapes for x in (example, None)]
        prompt = next((p for p in options if fits(p)), options[-1])
        size = token_estimate(q.BUILDER + prompt)
        if not fits(prompt):
            stop = f"the prompt is too big for the model: about {size} tokens and {REPLY_ROOM} for the reply, and it holds {CONTEXT}"
            break
        t0 = time.time()
        reply, tin, tout = q.ask([{"role": "system", "content": q.BUILDER}, {"role": "user", "content": prompt}])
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
            problems = q.check(target, tests)
            if problems:
                key = first_failure(problems)[1]
                repeated = seen.get(key)
                seen.setdefault(key, attempt)
        entry = q.log_attempt(card_path, target, attempt, problems, round(time.time() - t0), tin, tout, code,
                            handed_off=repeated is not None)
        print(f"{card_path.name} attempt {attempt}: {'PASS' if not problems else 'fail: ' + '; '.join(entry['problems'])} ({entry['seconds']}s)", flush=True)
        if not problems:
            print(f"PASSED in {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min")
            return 0
        if repeated is not None:
            for p in problems:  # in full, for the agent the build is handed to
                print(p[:1500])
            print(f"HANDED OFF: {key} (the first failure on attempts {repeated} and {attempt})")
            return q.HANDED_OFF
        if tin < size * 0.7:
            stop = f"the model read only {tin} of about {size} tokens, so the prompt was cut off"
            break
    for p in problems:
        print(p[:1500])
    if stop is None and attempt >= attempts:   # out of tries: the next builder takes it ("Qwen stops after three tries")
        print(f"HANDED OFF: no pass in {attempt} tries")
        return q.HANDED_OFF
    print(f"FAILED after {attempt} attempt(s), {round((time.time() - start) / 60, 1)} min" + (f"; stopped: {stop}" if stop else ""))
    return 1
