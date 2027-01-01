"""What a release of an approved work order does, worked out without running anything: the checks, the change log
entry, the commands that push, open the pull request into integration, merge it and attach Claude's edit tool, and
the Planner ticks, all in one write. spec/work_release.py runs them. The rules are the apps-release skill's.
"""

import re
import sys
from collections import Counter

import review_text, work_order
from work_decisions import latest_round, text_moved

APPS = ("planner", "builder", "trip", "menu", "exercise", "retirement")   # the version lines; anything else under src/ is the platform
BASE = "integration"
ON_TEST = "on the test site"   # the check a work order gets once its build is on the test site for review; failed, with why, when it could not go up


def approved(tasks):
    """The live tasks whose work order Ben approved and that are not yet released."""
    return [t for t in tasks if t.get("work") and not t.get("done") and not t.get("deleted")
            and work_order.stage(t) == "approved" and not text_moved(t)]


def line_of(target):
    app = target.split("/")[1] if target.startswith("src/") and target.count("/") > 1 else ""
    return app if app in APPS else "platform"


def last_version(changelog, line):
    return next((r["versions"][line] for r in changelog["releases"] if line in r.get("versions", {})), None)


def next_version(version, bump):
    if version is None:
        return "1.0.0"
    major, minor, patch = map(int, version.split("."))
    return f"{major}.{minor + 1}.0" if bump == "minor" else f"{major}.{minor}.{patch + 1}"


def versions(changelog, targets):
    """Each line the targets change, one step up: minor when it gains a screen (a .tsx file), else patch."""
    lines = {}
    for target in targets:
        bump = "minor" if target.endswith(".tsx") else "patch"
        line = line_of(target)
        lines[line] = "minor" if lines.get(line) == "minor" else bump
    return {line: next_version(last_version(changelog, line), bump) for line, bump in lines.items()}


def change_text(task):
    """The task's title as a change line: without its "Planner: " prefix, starting with a capital, ending in a stop. Once
    an earlier round was on the test site, the review's line on what changed since, so a fix never repeats the title."""
    review = latest_round(task, "build review")
    shown = any(c["name"] == ON_TEST and c["passed"] for c in task["work"].get("checks", []))
    since = review_text.under(review["body"], review_text.CHANGED) if shown and review and review["round"] > 1 else []
    text = since[0] if since else re.sub(r"^[A-Z][\w ]*: ", "", task["title"]).strip()
    return text[:1].upper() + text[1:] + ("" if text.endswith(".") else ".")


def app_of(task, targets):
    """The one line a task's change shows under: the app its title names when it changed that app, else the app with
    the most of its files, and the platform only when it changed no app."""
    lines = Counter(line_of(t) for t in targets)
    named = task["title"].split(":")[0].lower().split() if ":" in task["title"] else []
    return next((word for word in named if word in APPS and word in lines),
                next((line for line, _ in lines.most_common() if line != "platform"), "platform"))


def entry_for(changelog, released, build, time):
    """One change log entry for (task, targets) pairs released together: each line the targets change, one step up,
    and each task's change line once, under the app it is for."""
    found = versions(changelog, [t for _, targets in released for t in targets])
    changes = [{"app": app_of(task, targets), "text": change_text(task)} for task, targets in released if targets]
    return {"edition": "test", "build": build, "time": time, "versions": found, "changes": changes}


def entry(changelog, task, targets, build, time):
    return entry_for(changelog, [(task, targets)], build, time)


def build_number(count):
    """The build the version line shows once merged: `git rev-list --count origin/integration HEAD`, before the change
    log commit, plus that commit and the merge commit."""
    return count + 2


# The files the browser tests exercise: the app, the tests themselves, what is served, and how the site is built.
SCREENS = ("src/", "e2e/", "public/", "index.html", "vite.config.ts", "playwright.config.ts", "package.json",
           "package-lock.json")


def changes_screens(paths):
    """True when a changed file is one the browser tests exercise; a release of spec/ files alone does not need them."""
    return any(path.startswith(SCREENS) for path in paths)


def changed_files(diff_output):
    return [line.strip() for line in diff_output.splitlines() if line.strip()]


def checks(browser=True):
    # The runner's own Python, not the first python3 on its service's path, which may have no pytest (2026-12-24).
    found = [("provenance", [sys.executable, "spec/provenance.py"]), ("typecheck", ["npx", "tsc", "-b"]),
             ("lint", ["npx", "eslint", "."]), ("secrets", [sys.executable, "scripts/check_secrets.py", "--all"]),
             ("build", ["npm", "run", "build"]), ("unit tests", ["npx", "vitest", "run"]),
             ("runner tests", [sys.executable, "-m", "pytest", "spec", "-q"])]
    return found + ([("browser tests", ["npx", "playwright", "test"])] if browser else [])


def unbuilt(cards, state, up_to_date):
    """The work order's cards the build queue would build again: not recorded as built from their current text."""
    return [c for c in cards if not up_to_date(c, state.get(c, {}))]


def publish(branch, title, build, lines, titles=None, review=False):
    tasks = "\n".join(f"Planner task: {t}" for t in titles or [title])
    source = "the approved work order" if len(titles or [title]) == 1 else "the approved work orders"
    if review:
        source = "the work order waiting for Ben, put on the test site for his review"
    body = "\n".join(f"- {line}" for line in lines) + f"\n\nTest build {build}, from {source}.\n\n{tasks}"
    return [("push", ["git", "push", "-u", "origin", branch]),
            ("pull request", ["gh", "pr", "create", "--base", BASE, "--head", branch, "--title", title, "--body", body]),
            ("merge", ["gh", "pr", "merge", branch, "--merge"]),
            ("delete the branch on GitHub", ["git", "push", "origin", "--delete", branch])]   # it stays checked out here


def edit_tool_release(build, merge_commit, lines):
    """Attaches Claude's edit tool to the release, so the tool matches the app version it shipped with."""
    return ["gh", "release", "create", f"test-build-{build}", "dist-tools/planner-edit.mjs", "public/claude/SKILL.md",
            "--target", merge_commit, "--title", f"test build {build}", "--notes", "\n".join(lines), "--prerelease"]


def ticks(tasks, entry, pr_url, now):
    """One write for the whole release: each task's released check and note, then every task ticked done at once."""
    what = ", ".join(f"{line.capitalize()} {v}" for line, v in entry["versions"].items())
    calls = []
    for t in tasks:
        check = {"name": "released", "passed": True, "at": now, "output": f"test build {entry['build']}, {what}: {pr_url}"}
        note = f"{now[:10]}: released in test build {entry['build']} ({what}, {pr_url})."
        calls.append({"call": "setWork", "args": [{"task": t["title"]}, {**t["work"], "checks": [*t["work"]["checks"], check]}]})
        calls.append({"call": "save", "args": [{"task": t["title"]}, {"notes": note + ("\n\n" + t["notes"] if t.get("notes") else "")}]})
    return calls + [{"call": "completeTasks", "args": [[{"task": t["title"]} for t in tasks]]}]
