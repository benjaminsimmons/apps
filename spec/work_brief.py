"""A work order built from a brief ("Build queue: Claude writes a short brief, Qwen builds with Qwen Code, and Claude
reads the change"). The brief is the work order's document of type "cards", the name Planner's file has for what is
written before a build; it starts "# Brief". The builder finds the code itself, writes the tests, and changes files directly; every file under src/ it leaves is then
recorded in spec/runs.jsonl, so spec/provenance.py still proves nothing under src/ was changed outside a checked build.
"""

import json, pathlib, re, subprocess, time

import brief_files, work_decisions, work_order
from build_helpers import file_hash, passing_versions

HEADING = "# Brief"
WORDS_ASKED, WORD_LIMIT = 500, 1000   # about a page is asked for; only one far longer is refused, since writing it again costs Claude's tokens
BUILDS = ("src/", "tests/", "e2e/", "public/")   # where a build may change files; any other only when the brief names it
OUTSIDE = "only the brief's files changed"
DIFF_LIMIT = 80000             # characters of the change the reviewer is shown

FORMAT = f"""Write a brief: at most one page ({WORDS_ASKED} words), in plain words. Another agent builds from it. It
can search and read the code, so give no code and no line-by-line steps. Start with exactly `{HEADING}: <what changes>`, then:

## Why
One or two sentences.

## What to build
What changes and in which files. Give the exact name of anything another file or a test must call, and the exact words
the person will see. Say what must stay the same. Keep it to one to three files under src/ where you can. When a page
the app's guide or help describes changes, name that guide's file and what it should say.

## Done when
One bullet for every case, each one a test can check. This part matters most: the builder tests only what is here.
Cover the first use with nothing saved yet, an empty list, something finished, deleted or missing, the usual case, and
what must not change. If you would have to explain a case later, write it now.

Read the code first, so each name and file is real. When the task changes saved data or its logic is easy to get wrong,
write the tests too, after the brief: each under its own line `### File: tests/<name>.test.ts` (or `.test.tsx`), then its
whole text between two lines that are just {brief_files.FENCE}. The builder cannot change those. Give no other file."""


def is_brief(body):
    return (body or "").lstrip().startswith(HEADING)


def of(task):
    """The brief the task builds from: the latest, once it is approved or needs no approval, and '' until then. A task
    with none written this way (nobody writes briefs on the Agents page, or it is from before briefs) builds from its
    own title and notes."""
    doc = work_decisions.latest_round(task, "cards")
    if doc and not (work_order.approved(task, "cards") or not work_order.cards_need_approval(task)):
        return ""
    return doc["body"] if doc and is_brief(doc["body"]) else \
        f"{HEADING}: {task['title']}\n\n## What to build\n{task.get('notes') or 'What the title says.'}"


def text_only(body):
    """The brief without the tests it gives."""
    lines = body.splitlines()
    cut = next((i for i, line in enumerate(lines) if brief_files.FILE_LINE.match(line.strip())), len(lines))
    return "\n".join(lines[:cut]).strip()


def given_tests(body):
    return [path for path, _ in brief_files.files_in(body)]


def done_when(body):
    """The bullets under Done when."""
    found = re.search(r"^## Done when\s*\n(.*?)(?=^## |\Z)", text_only(body), re.M | re.S)
    return re.findall(r"^\s*[-*] (.+)$", found[1], re.M) if found else []


def check(body):
    """The brief step's own check: a page or less, with its cases, and no file but tests."""
    words = len(text_only(body).split())
    refused = [p for p in given_tests(body) if not p.startswith(("tests/", "e2e/")) or not brief_files.allowed(p)]
    why = (f"it does not start with `{HEADING}`" if not is_brief(body) else
           f"files a brief may not give: {', '.join(refused)}" if refused else
           "no bullet under a line that is just `## Done when`" if not done_when(body) else
           f"{words} words: a brief is at most {WORD_LIMIT}" if words > WORD_LIMIT else "")
    return {"name": "the brief is a page with its cases", "passed": not why, "output": why}


ONLY_CHANGED = ("Run only the tests for what you changed: `npx vitest related --run <the files you changed>`, and types and lint. "
                "Leave the full unit and browser suites: the build queue runs them all after you, and again before a release.")


def build_prompt(body, errors="", own_tests_only=True):
    """What the builder is told: the brief, whose tests to write, and what the last build got wrong."""
    given = given_tests(body)
    tests = (f"The tests in {', '.join(f'`{t}`' for t in given)} are already written and are right: if they and the code "
             f"disagree, change the code{'. They cannot be edited' if own_tests_only else ', unless a test is plainly wrong; then fix it and say so'}. "
             "Add tests for any case they leave out." if given else
             "Write the tests too: find the test file for the code you change, or make one, and add a test for each line "
             "under Done when.")
    failed = f"\n\n## What failed last time\nAn earlier build was thrown away because of this:\n\n{errors}" if errors else ""
    return (f"{text_only(body)}\n\n## Tests\n{tests}{failed}\n\n## Finish\nChange only files under src/, tests/, e2e/ and public/, and "
            "any other file the brief names. Leave no scratch or debug file behind. Do not write the same markup or logic "
            "twice: share it. Finish only when "
            + ("all tests, types and lint pass." if own_tests_only else f"those tests, types and lint pass. {ONLY_CHANGED}")
            + " Do not ask questions.")


def git(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, text=True).stdout


def changed_files(folder):
    """Every file changed, added or removed since the last commit."""
    names = [line for args in (["diff", "--name-only", "-z", "HEAD"], ["ls-files", "--others", "--exclude-standard", "-z"])
             for line in git(folder, *args).split("\0") if line]
    return sorted(dict.fromkeys(names))


def files_check(folder, body):
    """(name, passed, output): something changed, and nothing outside the build's folders and the files the brief names."""
    changed = changed_files(folder)
    named = set(re.findall(r"`([^`\s]+)`", text_only(body)))
    odd = [f for f in changed if not f.startswith(BUILDS) and f not in named]
    why = (f"files left behind or changed outside {', '.join(BUILDS)}: {', '.join(odd)}. Remove them, or put them back as they were" if odd
           else "" if changed else "no file was changed")
    return OUTSIDE, not why, why


def entry(folder, path, by, **more):
    return {"time": time.strftime("%Y-%m-%dT%H:%M:%S"), "file": path, "passed": True,
            "hash": file_hash((pathlib.Path(folder) / path).read_bytes()), "by": by, **more}


def append_runs(folder, entries):
    if not entries:
        return
    with open(pathlib.Path(folder) / "spec" / "runs.jsonl", "a") as log:
        log.write("".join(json.dumps(e) + "\n" for e in entries))


def record(folder, title, agent):
    """Logs every changed file under src/ as built for this task, before the trust checks; a build that fails them is
    reset, and this with it. The files logged."""
    files = [f for f in changed_files(folder) if f.startswith("src/") and (pathlib.Path(folder) / f).is_file()]
    append_runs(folder, [entry(folder, f, "brief", task=title, agent=agent) for f in files])
    return files


def files_built(folder, title):
    """The files under src/ the task's brief builds changed, in order: what its change log entry covers."""
    log = pathlib.Path(folder) / "spec" / "runs.jsonl"
    entries = [json.loads(line) for line in log.read_text().splitlines() if line.strip()] if log.exists() else []
    return list(dict.fromkeys(e["file"] for e in entries if e.get("by") == "brief" and e.get("task") == title))


def record_merged(folder):
    """After integration merged cleanly into a work branch: logs each file under src/ whose merged text is new, when both
    sides' own versions were built, so provenance knows it. Any other unknown file is left for provenance to refuse. The
    release runs every check on the merged code after this. The files logged."""
    folder = pathlib.Path(folder)
    if git(folder, "status", "--porcelain").strip() or len(git(folder, "log", "-1", "--format=%P").split()) != 2:
        return []
    both = [set(git(folder, "diff", "--name-only", side, "HEAD", "--", "src").splitlines()) for side in ("HEAD^1", "HEAD^2")]
    passing, merged = passing_versions(folder / "spec" / "runs.jsonl"), []
    for path in sorted(both[0] & both[1]):
        sides = [subprocess.run(["git", "-C", str(folder), "show", f"{side}:{path}"], capture_output=True) for side in ("HEAD^1", "HEAD^2")]
        if (folder / path).is_file() and all(s.returncode == 0 and file_hash(s.stdout) in passing.get(path, ()) for s in sides):
            merged.append(path)
    append_runs(folder, [entry(folder, path, "merge") for path in merged])
    return merged


def change(folder, base="origin/integration"):
    """(the files the work branch changed, the change itself as a diff), for the tester and the reviewer."""
    names = [f for f in git(folder, "diff", "--name-only", f"{base}...HEAD").splitlines() if not f.startswith("spec/")]
    diff = git(folder, "diff", f"{base}...HEAD", "--", *names) if names else ""
    return names, diff if len(diff) <= DIFF_LIMIT else diff[:DIFF_LIMIT] + "\n(the rest of the change is cut)"
