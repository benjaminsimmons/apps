"""What the model is told after a failed attempt: the first failure of the first failing check, kept short.

check() in qwen_build.py lists its problems in order (tests, then types, then lint), each headed by its check's name.
"""

import re

FAILURE_CHARS = 1200  # the most of the first failure the model is shown after a failed attempt
ERROR_LINES = 3       # how many type or lint errors it is shown
KINDS = {"TESTS FAILED:": "failing test", "TYPE ERRORS:": "type error", "LINT ERRORS:": "lint error"}
ERROR_LINE = {"TYPE ERRORS:": r"\S+\(\d+,\d+\): error", "LINT ERRORS:": r"\s+\d+:\d+\s+(error|warning)"}


def first_test(body):
    """A vitest report's first failure (the tests that share its error, then the error with no library stack
    lines): (lines, key, tests failed, tests shown)."""
    lines = body.splitlines()
    stopped = [l for l in lines if l.startswith("STOPPED:")]
    start = next((i for i, l in enumerate(lines) if l.strip().startswith("FAIL ")), None)
    if stopped or start is None:
        shown = stopped or [l for l in lines if l.strip() and not l.strip().startswith("RUN ")]
        return shown, (shown or [""])[0], 1, 1
    end = start
    while end < len(lines) and lines[end].strip().startswith("FAIL "):
        end += 1
    rest = []
    for l in lines[end:]:
        if l.startswith("⎯") or l.strip().startswith(("FAIL ", "Test Files ")):
            break
        if "node_modules" not in l:
            rest.append(l)
    while rest and not rest[-1].strip():
        rest.pop()
    names = [l.strip().removeprefix("FAIL").strip() for l in lines[start:end]]
    count = re.search(r"Tests\s+(\d+) failed", body)
    total = max(int(count[1]) if count else 0, sum(l.strip().startswith("FAIL ") for l in lines))
    error = [l for l in rest if l.strip()][:2]
    # "Error: Transform failed with 1 error:" says nothing until its next line, which names the error.
    key = error[0] + " " + re.sub(r":\d+:\d+|\(\d+,\d+\)", "", error[1]) if len(error) > 1 and error[0].endswith(":") else (error or [""])[0]
    return lines[start:end] + rest, names[0] + ": " + key, total, len(names)


def first_errors(head, body):
    """The first few type or lint errors: (lines, key without the line number, errors, errors shown)."""
    lines = [l for l in body.splitlines() if l.strip()]
    errors = [re.sub(r" {3,}", "  ", l) for l in lines if re.match(ERROR_LINE[head], l)] or lines or [""]
    key = re.sub(r"\(\d+,\d+\)|^\s*\d+:\d+", "", errors[0])
    return errors[:ERROR_LINES], key, len(errors), min(len(errors), ERROR_LINES)


def failure_parts(problem):
    head, _, body = problem.partition("\n")
    return (head, *(first_test(body) if head == "TESTS FAILED:" else first_errors(head, body)))


def first_failure(problems, limit=FAILURE_CHARS):
    """What the model is told after a failed attempt: only the first failing check of check()'s list, and in it
    only the first failure, cut to `limit` characters, then one line counting the problems left.
    Returns (text, key): `key` names the failure without line numbers, so the same mistake on a moved line is a repeat,
    and with the check's count of problems, so fixing one of several alike is not."""
    if problems[0].partition("\n")[0] not in KINDS:  # the reply could not be applied: short, shown as it is
        return "\n".join(problems)[:limit], problems[0][:300]
    head, shown, key, total, count = failure_parts(problems[0])
    text = head + "\n" + "\n".join(shown)
    text = text if len(text) <= limit else text[:limit].rstrip() + "\n... (cut)"
    plural = lambda n, noun: f"{n} {noun}" + ("s" if n != 1 else "")
    left = [plural(total - count, "more " + KINDS[head])] if total > count else []
    left += [plural(failure_parts(p)[3], KINDS[p.partition("\n")[0]]) for p in problems[1:] if p.partition("\n")[0] in KINDS]
    n = sum(int(part.split()[0]) for part in left)
    tail = (f"{plural(n, 'other problem')} {'remains' if n == 1 else 'remain'}: {', '.join(left)}. Fix this one first."
            if n else "The checks found no other problem.")
    return text + "\n\n" + tail, " ".join(f"{head} {key}".split())[:300] + f" ({plural(total, KINDS[head])})"
