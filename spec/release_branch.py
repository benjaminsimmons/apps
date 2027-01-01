"""Releases the branch checked out here to the test site with one command:

    python3 spec/release_branch.py <notes.json>             a practice run: only reads, and says each step
    python3 spec/release_branch.py <notes.json> --release   does it: only after Ben's yes

It runs the guides review when the app changed (spec/guides_review.py) and stops with its list when a guide is wrong, runs
every check, writes the change log entry and commits it last, pushes, opens the pull request into integration,
merges it, attaches Claude's edit tool to a GitHub release, and waits until the test site shows the build. It stops at
the first failure. The branch stays on GitHub. Then it emails Ben (spec/release_email.py), or says "Email Ben: ..." when that
is not set up. After it, for Claude: tick the tasks in Planner, and restart the build queue when it says to.
When every line of the guides review is a mistake, say why: --guides-checked "<why>".

The notes: {"title": "...", "tasks": ["<exact Planner title>"], "steps": {"planner": "minor", "platform": "patch"},
            "changes": [{"app": "planner", "text": "what the user can now do", "task": "<the title it finished, if one>"}]}
"""

import argparse, concurrent.futures, json, pathlib, re, sys, time, urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import guides_review, release_email  # noqa: E402
import release_plan as plan  # noqa: E402
from work_release import CHANGELOG, attach_edit_tool, local_time, run_command, stepper  # noqa: E402

SITE = "https://benjaminsimmons.github.io/apps/test/"
WAIT, POLL = 20 * 60, 20   # seconds to wait for the test site, and between looks
AT_ONCE = ("provenance", "lint", "secrets", "unit tests", "runner tests")   # after the build, which type-checks


def wrong_notes(notes):
    """What is wrong with the notes, or None."""
    steps, apps = notes.get("steps") or {}, {c["app"] for c in notes.get("changes") or []}
    if not notes.get("title") or not steps:
        return "the notes need a title, steps and changes"
    for line, step in steps.items():
        if line not in (*plan.APPS, "platform") or step not in ("minor", "patch"):
            return f"the notes' step {line}: {step} is not a version line with minor or patch"
    loose = [c["task"] for c in notes.get("changes") or [] if "task" in c and c["task"] not in notes.get("tasks", [])]
    if loose:
        return f"a change names a task the notes' tasks do not: {loose[0]}"
    odd = sorted(apps ^ set(steps))
    return f"the notes need both a step and a change for: {', '.join(odd)}" if odd else None


def only_corrects(checkout, run):
    """True when the branch only mends the words of old change log entries: the same builds and versions, in the same order."""
    try:
        was = json.loads(run(["git", "show", f"origin/{plan.BASE}:{CHANGELOG}"], checkout)[1])
        now = json.loads((checkout / CHANGELOG).read_text())
    except ValueError:
        return False
    return [{**r, "changes": 0} for r in was["releases"]] == [{**r, "changes": 0} for r in now["releases"]]


def not_ready(branch, checkout, run):
    """(why the branch cannot be released or None, the files it changes)"""
    if branch in ("", "main", plan.BASE):
        return "this checkout is not a branch of its own", []
    if run(["git", "status", "--porcelain"], checkout)[1].strip():
        return "there is work here that is not committed", []
    code, out = run(["git", "fetch", "-q", "origin", plan.BASE], checkout)
    if code != 0:
        return f"fetch failed: {out.strip()[-300:]}", []
    if run(["git", "merge-base", "--is-ancestor", f"origin/{plan.BASE}", "HEAD"], checkout)[0] != 0:
        return f"{branch} does not hold the latest integration: merge origin/{plan.BASE} into it first", []
    changed = plan.changed_files(run(["git", "diff", "--name-only", f"origin/{plan.BASE}...HEAD"], checkout)[1])
    if CHANGELOG in changed and not only_corrects(checkout, run):
        return f"{branch} already changes {CHANGELOG}: this command writes the entry", changed
    return (None if changed else f"{branch} has nothing to release"), changed


def run_checks(changed, step, said):
    """The build, then the checks that can share the computer, then the browser tests alone."""
    checks = dict(plan.checks(plan.changes_screens(changed)))
    if not step("build", checks["build"])[0]:
        return False
    with concurrent.futures.ThreadPoolExecutor() as pool:
        if not all([done[0] for done in pool.map(lambda name: step(name, checks[name]), AT_ONCE)]):
            return False
    if "browser tests" in checks:
        return step("browser tests", [*checks["browser tests"], "--workers=3"])[0]
    said.append("browser tests skipped: no file the screens use changed")
    return True


def restart_needed(changed):
    return any(f.startswith("spec/") and f.endswith((".py", ".cjs", ".Modelfile")) and "/test_" not in f for f in changed)


def guides_right(changed, checkout, review, checked, really, said):
    """True when no guide is left wrong by this release, or it changes nothing a guide describes."""
    if not any(f.startswith(("src/", "public/")) for f in changed):
        said.append("guides review skipped: nothing in the app changed")
    elif checked:
        said.append(f"guides review answered by hand: {checked}")
    elif not really:
        said.append("would run the guides review")
    else:
        clean, found = review(checkout)
        said.append("guides review passed" if clean else f"guides review found:\n{found}")
        return clean
    return True


def videos_to_remake(changed, checkout):
    """The training videos (e2e/training-video/<name>.txt) whose app or script this release changes."""
    names = sorted(p.stem for p in (pathlib.Path(checkout) / "e2e/training-video").glob("*-planner.txt"))
    return [n for n in names if any(f.startswith((f"src/{n.split('-')[0]}/", f"e2e/training-video/{n}")) for f in changed)]


def release(notes, *, checkout, repo, run=run_command, clock=local_time, live, really=False,
            review=guides_review.review, checked="", email=release_email.send):
    """(whether it finished, the lines it says)"""
    said = []
    def stop(why):
        return False, [*said, why]
    wrong = wrong_notes(notes)
    if wrong:
        return stop(wrong)
    branch = run(["git", "branch", "--show-current"], checkout)[1].strip()
    why, changed = not_ready(branch, checkout, run)
    if why:
        return stop(why)
    if not guides_right(changed, checkout, review, checked, really, said):
        return stop("stopped: put the guides right and commit them, then release again; nothing was pushed")
    step = stepper(said, run, not really, checkout)
    if not run_checks(changed, step, said):
        return stop("stopped: a check failed, and nothing was pushed")

    log, before = checkout / CHANGELOG, (checkout / CHANGELOG).read_text()
    changelog = json.loads(before)
    build = plan.build_number(int(run(["git", "rev-list", "--count", f"origin/{plan.BASE}", "HEAD"], checkout)[1]))
    entry = {"edition": "test", "build": build, "time": clock(),
             "versions": {line: plan.next_version(plan.last_version(changelog, line), s) for line, s in notes["steps"].items()},
             "changes": notes["changes"]}
    said.append(f"change log: test build {build}, {', '.join(f'{k} {v}' for k, v in entry['versions'].items())}")
    if really:
        log.write_text(json.dumps({**changelog, "releases": [entry, *changelog["releases"]]}, indent=2, ensure_ascii=False) + "\n")
    message = f"Change log: build {build}, {notes['title']}\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
    for name, argv in (("change log test", ["npx", "vitest", "run", "tests/shared-changelog.test.ts"]),
                       ("commit the change log", ["git", "commit", "-q", "-m", message, "--", CHANGELOG])):
        if not step(name, argv)[0]:
            log.write_text(before)
            return stop("stopped: the change log entry was put back, and nothing was pushed")

    lines, url = [c["text"] for c in notes["changes"]], "<the pull request>"
    for name, argv in publish(branch, notes, build, lines):
        if name == "pull request" and really and run(["gh", "pr", "view", branch, "--json", "state", "-q", ".state"], checkout)[1].strip() == "OPEN":
            said.append("pull request already open: used again")
        elif not step(name, argv)[0]:
            return stop(f"stopped at {name}: look at the branch on GitHub before trying again")
    if not really:
        return True, [*said, "would attach the edit tool, then wait for the test site", "practice run: nothing was changed"]

    url = run(["gh", "pr", "view", branch, "--json", "url", "-q", ".url"], checkout)[1].strip()
    merged = run(["gh", "pr", "view", branch, "--json", "mergeCommit", "-q", ".mergeCommit.oid"], checkout)[1].strip()
    if not attach_edit_tool(repo, build, merged, lines, step):
        return stop(f"merged ({url}), but the edit tool was not attached")
    if restart_needed(changed):
        said.append("restart the build queue: this release changes its scripts")
    for video in videos_to_remake(changed, checkout):
        said.append(f"the {video} training video is now out of date: npm run training-video -- {video}")
    count = int(run(["git", "rev-list", "--count", f"origin/{plan.BASE}"], checkout)[1])
    if count != build:
        return stop(f"merged ({url}), but the site will show build {count}, not {build}: correct the entry in the next release")
    if not live(build):
        return stop(f"merged ({url}), but build {build} is not live yet: check the publish job on GitHub")
    said.append(email(f"Test build {build}: {notes['title']}", lines, url))
    return True, [*said, f"live: test build {build}, {url}"]


def publish(branch, notes, build, lines):
    """Push, pull request and merge. The branch is left on GitHub: Ben deletes branches."""
    tasks = "".join(f"\nPlanner task: {t}" for t in notes.get("tasks", []))
    body = "\n".join(f"- {line}" for line in lines) + f"\n\nTest build {build}.\n{tasks}\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)"
    return [("push", ["git", "push", "-u", "origin", branch]),
            ("pull request", ["gh", "pr", "create", "--base", plan.BASE, "--head", branch, "--title", notes["title"], "--body", body]),
            ("merge", ["gh", "pr", "merge", branch, "--merge"])]


def shows(build):
    """True when the script the test site serves now carries this build's number."""
    def read(url):
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Cache-Control": "no-cache"}), timeout=30) as page:
            return page.read().decode()
    try:
        script = re.search(r'src="\./(assets/index-[^"]+\.js)"', read(f"{SITE}?{time.time()}"))
        return bool(script) and f"{build} (" in read(SITE + script[1])
    except OSError:
        return False


def wait_until_live(build):
    until = time.time() + WAIT
    while time.time() < until:
        if shows(build):
            return True
        time.sleep(POLL)
    return False


def main(argv=None):
    p = argparse.ArgumentParser(description="Release this branch to the test site.")
    p.add_argument("notes", type=pathlib.Path)
    p.add_argument("--release", action="store_true", help="really do it; without this it is a practice run")
    p.add_argument("--guides-checked", default="", metavar="WHY", help="release though the guides review listed something, saying why it is wrong")
    args = p.parse_args(argv)
    checkout = pathlib.Path(__file__).resolve().parent.parent
    ok, said = release(json.loads(args.notes.read_text()), checkout=checkout, repo=checkout, live=wait_until_live, really=args.release,
                       checked=args.guides_checked)
    print("\n".join(said))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
