"""Releases an approved work order with one script, from its own checkout and branch (spec/work_branch.py):

    python3 spec/work_release.py --planner "<Ben's Planner file>" [--copy <runner's copy>] [--task "<title>"]
                                 [--no-browser-tests] [--dry-run]

For each approved task (or the one named): every card the work order built must be recorded as built from its
current text, and every check must pass (spec/release_plan.py). The browser tests run only when the branch changes a
file the screens use (src/, e2e/, public/ or the site build); a release of spec/ files alone says it skipped them. Then it adds the change log entry, commits it last,
pushes the branch, opens the pull request into integration, merges it, deletes the branch on GitHub, attaches
Claude's edit tool to the release from a clean checkout of the merge, and ticks the task in the runner's copy in one
write. It stops at the first failure, before anything is written or pushed when a check fails. --dry-run runs only
the reads and says each step it would take. The guides review is the work order's review step; the email after
the release is left to Claude, since it needs the Gmail connector.
"""

import argparse, json, pathlib, subprocess, sys

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import release_plan as plan  # noqa: E402
import run_queue, work_branch, work_cards, work_queue  # noqa: E402
from agents import contract  # noqa: E402
from build_helpers import card_fields  # noqa: E402
from work_files import default_copy, planner_edit, read_planner  # noqa: E402


def run_command(argv, cwd):
    done = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
    return done.returncode, done.stdout + done.stderr


def local_time():
    import datetime
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def release(task, *, repo, planner, copy, run=run_command, write_progress=planner_edit, dry_run=False, browser=True,
            now=contract.now, clock=local_time):
    """Releases one task; the lines it says. Raises nothing: a failure is the last line said."""
    said, title = [], task["title"]
    if plan.approved([task]) != [task]:
        return [f"{title}: not approved, so not released"]
    branch = work_branch.branch_for(task)
    checkout = pathlib.Path(repo) / ".claude" / "worktrees" / branch
    cards = [work_cards.card_file(c) for c in work_cards.cards_to_build(task)]
    left = plan.unbuilt(cards, run_queue.load_state(checkout / "spec"), lambda n, e: work_queue.up_to_date(checkout, n, e))
    if left:
        return [f"{title}: not built from their current text, so the queue would build them again: {', '.join(left)}"]

    def step(name, argv, cwd=checkout):
        if dry_run:
            said.append(f"would run {name}: {' '.join(argv)[:200]}")
            return True, ""
        code, out = run(argv, cwd)
        said.append(f"{name} {'passed' if code == 0 else 'failed'}" + ("" if code == 0 else f": {out.strip()[-1000:]}"))
        return code == 0, out.strip()

    changed = plan.changed_files(run(["git", "diff", "--name-only", f"origin/{plan.BASE}...HEAD"], checkout)[1])
    if browser and not plan.changes_screens(changed):
        browser = False
        said.append(f"browser tests skipped: no file the screens use changed (only {', '.join(changed)})")
    for name, argv in plan.checks(browser):
        if not step(name, argv)[0]:
            return said
    changelog = json.loads((checkout / "changelog.json").read_text())
    count = int(run(["git", "rev-list", "--count", f"origin/{plan.BASE}", "HEAD"], checkout)[1].strip())
    entry = plan.entry(changelog, task, [card_fields((checkout / "spec/cards" / c).read_text())[0] for c in cards],
                       plan.build_number(count), clock())
    lines, build = [c["text"] for c in entry["changes"]], entry["build"]
    if dry_run:
        said.append(f"would add the change log entry: test build {build}, {entry['versions']}, {lines}")
    else:
        (checkout / "changelog.json").write_text(json.dumps({**changelog, "releases": [entry, *changelog["releases"]]},
                                                            indent=1, ensure_ascii=False) + "\n")
        if not step("change log test", ["npx", "vitest", "run", "tests/shared-changelog.test.ts"])[0]:
            return said
        work_branch.commit(checkout, title, f"change log, test build {build}")
    for name, argv in plan.publish(branch, title, build, lines):
        if not step(name, argv)[0]:
            return said
    url = "<the pull request>" if dry_run else run(["gh", "pr", "view", branch, "--json", "url", "-q", ".url"], checkout)[1].strip()
    merged = "<the merge commit>" if dry_run else \
        run(["gh", "pr", "view", branch, "--json", "mergeCommit", "-q", ".mergeCommit.oid"], checkout)[1].strip()
    if dry_run:
        said.append(f"would attach the edit tool: {' '.join(plan.edit_tool_release(build, merged, lines))[:200]}")
    elif not attach_edit_tool(repo, build, merged, lines, step):
        return said
    calls = plan.ticks([task], entry, url, now())
    if dry_run:
        said.append(f"would write {len(calls)} Planner calls to {copy.name}: {', '.join(c['call'] for c in calls)}")
        return said
    write_progress(calls, pathlib.Path(planner), pathlib.Path(copy))
    said.append(f"released {title} in test build {build}: {url}; ticked in {copy.name}. Email Ben: {' '.join(lines)}")
    return said


def attach_edit_tool(repo, build, merged, lines, step):
    """Builds Claude's edit tool on the merge commit, in a clean checkout made and removed here, and attaches it."""
    clean = pathlib.Path(repo) / ".claude" / "worktrees" / f"release-test-build-{build}"
    for name, argv, cwd in (("fetch", ["git", "fetch", "-q", "origin", plan.BASE], repo),
                            ("clean checkout", ["git", "worktree", "add", "--detach", str(clean), merged], repo),
                            ("set up", ["npm", "ci", "--no-audit", "--no-fund"], clean),
                            ("edit tool", ["npm", "run", "edit-tool"], clean),
                            ("release", plan.edit_tool_release(build, merged, lines), clean)):
        if not step(name, argv, cwd)[0]:
            return False
    step("remove the clean checkout", ["git", "worktree", "remove", "--force", str(clean)], repo)
    return True


def main(argv=None):
    p = argparse.ArgumentParser(description="Release approved work orders into integration.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--copy", type=pathlib.Path, help="the runner's copy the ticks go to (default: the one beside Ben's file)")
    p.add_argument("--task", help="the one task to release (default: every approved one)")
    p.add_argument("--repo", type=pathlib.Path, default=SPEC.parent, help="the repository the work orders' checkouts are in")
    p.add_argument("--no-browser-tests", action="store_true")
    p.add_argument("--dry-run", action="store_true", help="run only the reads, and say every step it would take")
    args = p.parse_args(argv)
    copy = args.copy or default_copy(args.planner)
    tasks, _ = read_planner(args.planner, [copy])
    chosen = [t for t in tasks if t["title"] == args.task] if args.task else plan.approved(tasks)
    for task in chosen:
        print("\n".join(release(task, repo=args.repo, planner=args.planner, copy=copy, dry_run=args.dry_run,
                                browser=not args.no_browser_tests)))
    if not chosen:
        print("No approved work order to release." if not args.task else f"No task {args.task!r}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
