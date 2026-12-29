"""Releases an approved work order with one script, from its own checkout and branch (spec/work_branch.py):

    python3 spec/work_release.py --planner "<Ben's Planner file>" [--copy <runner's copy>] [--task "<title>"]
                                 [--together] [--no-browser-tests] [--dry-run]

--together releases every approved task as one test build: their branches merged into one release branch, one run of
the checks, one change log entry naming them all, one pull request and one Planner write.

For each approved task (or the one named): every card the work order built must be recorded as built from its
current text, and every check must pass (spec/release_plan.py). The browser tests run only when the branch changes a
file the screens use (src/, e2e/, public/ or the site build); a release of spec/ files alone says it skipped them. Then it adds the change log entry, commits it last,
pushes the branch, opens the pull request into integration, merges it, deletes the branch on GitHub, attaches
Claude's edit tool to the release from a clean checkout of the merge, and ticks the task in the runner's copy in one
write. It stops at the first failure, before anything is written or pushed when a check fails. --dry-run runs only
the reads and says each step it would take. The guides review is the work order's review step; the email after
the release is left to Claude, since it needs the Gmail connector.

--for-review puts each work order waiting for Ben's build review onto the test site the same way, without ticking it,
so he can follow its walkthrough on the real screens (Ben's choice, 2026-12-24, for "Build queue: a work order waiting
for review is built where Ben can open it"); the runner does this before every pass. A work order already on
integration is left alone, and once approved it is ticked without a second build. One approved before it was on the test
site is released then. A conflict with integration that is only in the cards' Exact code sections is settled by
rebuilding those cards (spec/work_settle.py); one that cannot go up says why in its work order ("Planner: tell me a build is ready only
once it is on the test site, and still ship one I approve early": Planner lists a build only with its ON_TEST check).
"""

import argparse, json, pathlib, subprocess, sys

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import release_plan as plan  # noqa: E402
import run_queue, work_branch, work_brief, work_cards, work_queue, work_settle  # noqa: E402
from agents import contract  # noqa: E402
from build_helpers import card_fields  # noqa: E402
from work_files import default_copy, planner_edit, read_planner  # noqa: E402


ON_TEST = "on the test site"   # the check a work order gets once its build is on the test site for review; failed, with why, when it could not go up
CHANGELOG = "changelog.json"


def run_command(argv, cwd):
    done = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
    return done.returncode, done.stdout + done.stderr


def local_time():
    import datetime
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def waiting_build(task):
    """True when the task waits on Ben's review of a build: its latest document is the build review."""
    docs = (task.get("work") or {}).get("documents") or []
    return not task.get("done") and not task.get("deleted") and bool(docs) and docs[-1]["type"] == "build review" and docs[-1]["body"] \
        and plan.work_order.stage(task) == "waiting for Ben"


def ready(task, repo, run, review=False):
    """(the task's checkout, its cards) when it is approved (or, for review, waits on Ben's build review) and every card
    is built from its current text, else the line saying why not."""
    title = task["title"]
    if review and not waiting_build(task):
        return f"{title}: not waiting for Ben, so not put on the test site"
    if not review and plan.approved([task]) != [task]:
        return f"{title}: not approved, so not released"
    checkout = pathlib.Path(repo) / ".claude" / "worktrees" / work_branch.branch_for(task)
    if not checkout.is_dir():
        return f"{title}: its checkout {checkout} is missing"
    cards = [work_cards.card_file(c) for c in work_cards.cards_to_build(task)]
    left = plan.unbuilt(cards, run_queue.load_state(checkout / "spec"), lambda n, e: work_queue.up_to_date(checkout, n, e))
    if left:
        return f"{title}: not built from their current text, so the queue would build them again: {', '.join(left)}"
    return checkout, cards


def stepper(said, run, dry_run, default_cwd):
    def step(name, argv, cwd=default_cwd):
        if dry_run:
            said.append(f"would run {name}: {' '.join(argv)[:200]}")
            return True, ""
        code, out = run(argv, cwd)
        said.append(f"{name} {'passed' if code == 0 else 'failed'}" + ("" if code == 0 else f": {out.strip()[-1000:]}"))
        return code == 0, out.strip()
    return step


COPIED = "the runner's current spec/ scripts"   # the subject older runners committed their copies under; still settled on old branches


def conflicted(checkout, run):
    return run(["git", "diff", "--name-only", "--diff-filter=U"], checkout)[1].split()


def settle(checkout, run, said, clean):
    """True when the merge's conflicts are not real clashes and are settled: scripts the runner copied in and the change
    log take integration's copy, then cards whose Exact code sections alone conflict are rebuilt. The cards need a
    checkout that was `clean` before the merge, since a failed rebuild puts it back to its last commit."""
    if settle_copied_scripts(checkout, run, said):
        return True
    conflicts = conflicted(checkout, run)
    if not clean or not any(c.startswith("spec/cards/") for c in conflicts):
        return False
    if CHANGELOG in conflicts:   # only a failed try at releasing changes it, and the release writes its entry again
        conflicts.remove(CHANGELOG)
        for argv in (["git", "checkout", "--theirs", "--", CHANGELOG], ["git", "add", "--", CHANGELOG]):
            run(argv, checkout)
    return work_settle.settle_cards(checkout, conflicts, f"origin/{plan.BASE}", run, said)


def settle_copied_scripts(checkout, run, said):
    """True when every conflict of the merge is in a script the runner copied into the branch: integration's copy of
    those is newer and is not the task's work, so it is taken and the merge committed. The change log is settled the
    same way: a task never changes it, only a try at releasing it does, and the release writes its entry again."""
    conflicts = conflicted(checkout, run)
    copied = set(run(["git", "log", f"--grep={COPIED}", "--format=", "--name-only", f"origin/{plan.BASE}..HEAD"], checkout)[1].split())
    if not conflicts or not set(conflicts) <= copied | {CHANGELOG}:
        return False
    for argv in (["git", "checkout", "--theirs", "--", *conflicts], ["git", "add", "--", *conflicts], ["git", "commit", "--no-edit", "-q"]):
        if run(argv, checkout)[0] != 0:
            return False
    said.append(f"took integration's copy of {', '.join(conflicts)}: not the task's own work")
    return True


def take_in_integration(checkout, run, said, step):
    """Merges integration into the work branch, settling what is not the task's work; False when a conflict is left.
    The branch then has integration's change log exactly: entries from tries that failed after writing one are dropped."""
    clean = run(["git", "status", "--porcelain"], checkout)[1].strip() == ""
    if not step("take in integration", ["git", "merge", "--no-edit", f"origin/{plan.BASE}"])[0] and \
            not settle(checkout, run, said, clean):
        return False
    if run(["git", "diff", "--quiet", f"origin/{plan.BASE}", "HEAD", "--", CHANGELOG], checkout)[0] == 1:
        for argv in (["git", "checkout", f"origin/{plan.BASE}", "--", CHANGELOG],
                     ["git", "commit", "-q", "-m", "Integration's change log: the release writes this branch's entry"]):
            run(argv, checkout)
    return True


def restore_copied_scripts(checkout, run, said):
    """After integration is taken in: every script the runner copied into the branch that still differs from
    integration's (a copy git merged with no conflict, such as an older spec/start_queue.py) becomes integration's,
    in one commit. The task's own changes are never in those copies (work_branch.current_scripts keeps them)."""
    copied = sorted(set(run(["git", "log", f"--grep={COPIED}", "--format=", "--name-only", f"origin/{plan.BASE}..HEAD"], checkout)[1].split()))
    if not copied:
        return
    stale = run(["git", "diff", "--name-only", "--diff-filter=M", f"origin/{plan.BASE}", "HEAD", "--", *copied], checkout)[1].split()
    if not stale:
        return
    for argv in (["git", "checkout", f"origin/{plan.BASE}", "--", *stale],
                 ["git", "commit", "-q", "-m", f"Integration's copy of the scripts the runner had copied in: {', '.join(stale)}"]):
        if run(argv, checkout)[0] != 0:
            return
    said.append(f"took integration's copy of {', '.join(stale)}: scripts the runner had copied in")


def on_test(checkout, run, shown=False):
    """True when the checkout's work is all on integration already. With `shown` (the work order has been on the test
    site), also when it differs from integration only in spec/ Python: the runner copies its own scripts into the
    branch each pass (work_branch.current_scripts), which is not the task's work and must not put it up again (the
    Exercise build went up as test builds 2326 and 2331 on 2026-12-24)."""
    run(["git", "fetch", "-q", "origin", plan.BASE], checkout)
    if run(["git", "merge-base", "--is-ancestor", "HEAD", f"origin/{plan.BASE}"], checkout)[0] == 0:
        return True
    if not shown:
        return False
    # Three dots: only what the branch changed since it left integration, not integration's own newer work.
    code, out = run(["git", "diff", "--name-only", f"origin/{plan.BASE}...HEAD", "--", ".",
                     ":(exclude)spec/*.py", ":(exclude)spec/agents/*.py"], checkout)
    return code == 0 and out.strip() == ""


def was_shown(task):
    return any(c["name"] == ON_TEST and c["passed"] for c in task["work"]["checks"])


def shown_since_built(task):
    """True when an ON_TEST check is no older than the latest passing build or fix, as src/planner/onTestSite.ts reads it."""
    built = [when(s["at"]) for s in task["work"].get("steps", []) if s["role"] in ("build", "fix") and s["result"] == "passed"]
    return any(c["name"] == ON_TEST and c["passed"] and all(when(c["at"]) >= b for b in built) for c in task["work"]["checks"])


def when(at):
    import datetime
    return datetime.datetime.fromisoformat(at.replace("Z", "+00:00"))


def with_check(task, passed, output, at):
    """The call that gives the work order its ON_TEST check, in place of any failed one before it."""
    kept = [c for c in task["work"]["checks"] if c["name"] != ON_TEST or c["passed"]]
    check = {"name": ON_TEST, "passed": passed, "at": at, "output": output}
    return {"call": "setWork", "args": [{"task": task["title"]}, {**task["work"], "checks": [*kept, check]}]}


def keep_merged(checkout, title, said):
    """Two builds, one from a brief, changed different parts of the same file and git merged them: the merged file is
    recorded, so provenance knows it. Every check runs on it after this."""
    merged = work_brief.record_merged(checkout)
    if merged:
        work_branch.commit(checkout, title, "recorded the files two builds changed")
        said.append(f"kept both builds' work in {', '.join(merged)}")


def ship(tasks, cards, *, checkout, branch, title, said, repo, copy, planner, run, write_progress, dry_run, browser, now, clock,
         review=False, catch_up=False):
    """From a checkout holding every task's work: the checks once, one change log entry, the pull request, the edit
    tool, and every task ticked in one write. `cards` is each task's cards, in order. With `catch_up`, a work branch
    first takes in integration, so the checks run on what will be merged and the change log entry and build number
    follow the latest release."""
    step = stepper(said, run, dry_run, checkout)
    if catch_up:
        step("fetch", ["git", "fetch", "-q", "origin", plan.BASE])
        if not (step("take in integration", ["git", "merge", "--no-edit", f"origin/{plan.BASE}"])[0] if dry_run
                else take_in_integration(checkout, run, said, step)):
            files = conflicted(checkout, run)
            run(["git", "merge", "--abort"], checkout)
            said.append(f"{title}: its branch conflicts with integration in {', '.join(files) or 'cards that could not be rebuilt'}; "
                        "nothing was pushed: fix it through its cards, then try again")
            return said
        if not dry_run:
            keep_merged(checkout, title, said)
            restore_copied_scripts(checkout, run, said)
    changed = plan.changed_files(run(["git", "diff", "--name-only", f"origin/{plan.BASE}...HEAD"], checkout)[1])
    if browser and not plan.changes_screens(changed):
        browser = False
        said.append(f"browser tests skipped: no file the screens use changed (only {', '.join(changed)})")
    for name, argv in plan.checks(browser):
        if not step(name, argv)[0]:
            return said
    changelog = json.loads((checkout / "changelog.json").read_text())
    count = int(run(["git", "rev-list", "--count", f"origin/{plan.BASE}", "HEAD"], checkout)[1].strip())
    targets = [[card_fields((checkout / "spec/cards" / c).read_text())[0] for c in mine] or work_brief.files_built(checkout, task["title"])
               for task, mine in zip(tasks, cards)]
    entry = plan.entry_for(changelog, list(zip(tasks, targets)), plan.build_number(count), clock())
    lines, build, titles = [c["text"] for c in entry["changes"]], entry["build"], [t["title"] for t in tasks]
    if dry_run:
        said.append(f"would add the change log entry: test build {build}, {entry['versions']}, {lines}")
    else:
        (checkout / "changelog.json").write_text(json.dumps({**changelog, "releases": [entry, *changelog["releases"]]},
                                                            indent=2, ensure_ascii=False) + "\n")
        if not step("change log test", ["npx", "vitest", "run", "tests/shared-changelog.test.ts"])[0]:
            return said
        work_branch.commit(checkout, title, f"change log, test build {build}", titles)
    for name, argv in plan.publish(branch, title, build, lines, titles, review):
        if name == "pull request" and not dry_run and \
                run(["gh", "pr", "view", branch, "--json", "state", "-q", ".state"], checkout)[1].strip() == "OPEN":
            said.append("pull request already open: used again")   # a try whose merge failed left it (GitHub's 502, 2026-12-24)
            continue
        if not step(name, argv)[0]:
            return said
    url = "<the pull request>" if dry_run else run(["gh", "pr", "view", branch, "--json", "url", "-q", ".url"], checkout)[1].strip()
    merged = "<the merge commit>" if dry_run else \
        run(["gh", "pr", "view", branch, "--json", "mergeCommit", "-q", ".mergeCommit.oid"], checkout)[1].strip()
    if dry_run:
        said.append(f"would attach the edit tool: {' '.join(plan.edit_tool_release(build, merged, lines))[:200]}")
    elif not attach_edit_tool(repo, build, merged, lines, step):
        return said
    if review:
        return put_on_test(tasks[0], entry, url, now(), said, write_progress, planner, copy, dry_run, lines)
    calls = plan.ticks(tasks, entry, url, now())
    if dry_run:
        said.append(f"would write {len(calls)} Planner calls to {copy.name}: {', '.join(c['call'] for c in calls)}")
        return said
    write_progress(calls, pathlib.Path(planner), pathlib.Path(copy))
    what = title if len(tasks) == 1 else f"{len(tasks)} tasks together ({'; '.join(titles)})"
    said.append(f"released {what} in test build {build}: {url}; ticked in {copy.name}. Email Ben: {' '.join(lines)}")
    return said


def put_on_test(task, entry, url, at, said, write_progress, planner, copy, dry_run, lines):
    """The work order's ON_TEST check and a note: still Ben's to approve, so it is not ticked."""
    note = f"{at[:10]}: on the test site in test build {entry['build']} for your review ({url})."
    calls = [with_check(task, True, f"test build {entry['build']}: {url}", at),
             {"call": "save", "args": [{"task": task["title"]}, {"notes": note + ("\n\n" + task["notes"] if task.get("notes") else "")}]}]
    if dry_run:
        said.append(f"would write {len(calls)} Planner calls to {copy.name}: {', '.join(c['call'] for c in calls)}")
        return said
    write_progress(calls, pathlib.Path(planner), pathlib.Path(copy))
    said.append(f"on the test site for review: {task['title']} in test build {entry['build']}: {url}. Email Ben: {' '.join(lines)}")
    return said


def tick_from_test(task, at, write_progress, planner, copy, dry_run):
    """An approved work order whose build went onto the test site for review: ticked, naming that build."""
    shown = ([c["output"] for c in task["work"]["checks"] if c["name"] == ON_TEST and c["passed"]] or ["an earlier merge"])[-1]
    check = {"name": "released", "passed": True, "at": at, "output": f"{shown} (put on the test site for review)"}
    note = f"{at[:10]}: approved; it went onto the test site for review in {shown}."
    calls = [{"call": "setWork", "args": [{"task": task["title"]}, {**task["work"], "checks": [*task["work"]["checks"], check]}]},
             {"call": "save", "args": [{"task": task["title"]}, {"notes": note + ("\n\n" + task["notes"] if task.get("notes") else "")}]},
             {"call": "completeTasks", "args": [[{"task": task["title"]}]]}]
    if dry_run:
        return [f"would tick {task['title']}: already on the test site in {shown}"]
    write_progress(calls, pathlib.Path(planner), pathlib.Path(copy))
    return [f"released {task['title']} in {shown}, put on the test site for review; ticked in {copy.name}"]


def release(task, *, repo, planner, copy, run=run_command, write_progress=planner_edit, dry_run=False, browser=True,
            now=contract.now, clock=local_time):
    """Releases one task from its own checkout and branch; the lines it says. Raises nothing: a failure is the last line said."""
    found = ready(task, repo, run)
    if isinstance(found, str):
        return [found]
    checkout, cards = found
    if (was_shown(task) or not dry_run) and on_test(checkout, run, shown=was_shown(task)):
        return tick_from_test(task, now(), write_progress, planner, copy, dry_run)
    return ship([task], [cards], checkout=checkout, branch=work_branch.branch_for(task), title=task["title"], said=[],
                repo=repo, copy=copy, planner=planner, run=run, write_progress=write_progress, dry_run=dry_run,
                browser=browser, now=now, clock=clock, catch_up=True)


def for_review(task, *, repo, planner, copy, run=run_command, write_progress=planner_edit, dry_run=False, browser=True,
               now=contract.now, clock=local_time):
    """Puts a work order waiting on Ben's build review onto the test site; the lines it says."""
    found = ready(task, repo, run, review=True)
    if isinstance(found, str):
        return [found]
    checkout, cards = found
    if on_test(checkout, run, shown=was_shown(task)):
        if not shown_since_built(task) and not dry_run:
            # Merged by hand, or a fix that changed no file: without a check later than its build Planner never lists it
            last = [c["output"] for c in task["work"]["checks"] if c["name"] == ON_TEST and c["passed"]]
            write_progress([with_check(task, True, last[-1] if last else "its work is already in integration", now())],
                           pathlib.Path(planner), pathlib.Path(copy))
        return [f"{task['title']}: already on the test site"]
    return ship([task], [cards], checkout=checkout, branch=work_branch.branch_for(task), title=task["title"], said=[],
                repo=repo, copy=copy, planner=planner, run=run, write_progress=write_progress, dry_run=dry_run,
                browser=browser, now=now, clock=clock, review=True, catch_up=True)


def review_waiting(planner, copy, repo, **more):
    """Every work order waiting on Ben's build review, put onto the test site, and every one he has approved, released
    (or only ticked, when it is there already); the lines said. One that stops says why in its work order."""
    tasks, _ = read_planner(planner, [copy])
    lines = []
    for t in tasks:
        how = for_review if t.get("work") and waiting_build(t) else release if plan.approved([t]) else None
        if how:
            said = how(t, repo=repo, planner=planner, copy=copy, **more)
            say_why_stopped(t, said, planner, copy, **more)
            lines += said
    return lines


def why_stopped(task, said):
    """Why a try at the test site stopped, short and the same each time for the same cause; None when it did not stop.
    A failed step's own output, which differs from run to run, stays in the runner's log."""
    last = said[-1] if said else ""
    if last.startswith((ON_TEST, "released ", "would ")) or last.endswith("already on the test site"):
        return None
    step, failed_step, _ = last.partition(" failed")
    return step + failed_step if failed_step else last.removeprefix(task["title"] + ": ").split("\n")[0][:300]


def say_why_stopped(task, said, planner, copy, *, write_progress=planner_edit, dry_run=False, now=contract.now, **_):
    why = why_stopped(task, said)
    told = [c["output"] for c in task["work"]["checks"] if c["name"] == ON_TEST and not c["passed"]]
    if why and not dry_run and told[-1:] != [why]:
        write_progress([with_check(task, False, why, now())], pathlib.Path(planner), pathlib.Path(copy))


def release_together(tasks, *, repo, planner, copy, run=run_command, write_progress=planner_edit, dry_run=False,
                     browser=True, now=contract.now, clock=local_time, setup=work_branch.npm_ci):
    """Releases several approved tasks as one test build: their branches merged into one release branch from
    integration, then one run of the checks, one change log entry naming them all, one pull request, one write."""
    found = [ready(t, repo, run) for t in tasks]
    if any(isinstance(f, str) for f in found):
        return [f for f in found if isinstance(f, str)]
    branch = f"release-together-{len(tasks)}-tasks"
    checkout, said = pathlib.Path(repo) / ".claude" / "worktrees" / branch, []
    step = stepper(said, run, dry_run, checkout)
    made = [("fetch", ["git", "fetch", "-q", "origin", plan.BASE], repo),
            ("release branch", ["git", "worktree", "add", "-q", "-b", branch, str(checkout), f"origin/{plan.BASE}"], repo)]
    made += [(f"merge {work_branch.branch_for(t)}", ["git", "merge", "--no-ff", "--no-edit", work_branch.branch_for(t)], checkout)
             for t in tasks]
    for name, argv, cwd in made:
        if not step(name, argv, cwd)[0]:
            if argv[1] == "merge" and not dry_run:
                files = run(["git", "diff", "--name-only", "--diff-filter=U"], checkout)[1].split()
                run(["git", "merge", "--abort"], checkout)
                said.append(f"merge of {argv[-1]} conflicts in {', '.join(files) or 'files git did not name'}: "
                            "nothing was released; combine the branches through their cards, then release again")
            return said
        if argv[1] == "merge" and not dry_run:
            keep_merged(checkout, f"Release {len(tasks)} approved work orders together", said)
    if dry_run:
        said.append(f"would run the checks once, add one change log entry for {len(tasks)} tasks, publish, and tick them in one write")
        return said
    setup(checkout)
    return ship(tasks, [cards for _, cards in found], checkout=checkout, branch=branch,
                title=f"Release {len(tasks)} approved work orders together", said=said, repo=repo, copy=copy,
                planner=planner, run=run, write_progress=write_progress, dry_run=False, browser=browser, now=now, clock=clock)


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


def failed(said):
    """True unless the last line says the release finished (or, in a dry run, what it would do)."""
    return not said or not said[-1].startswith(("released ", "would "))


def main(argv=None):
    p = argparse.ArgumentParser(description="Release approved work orders into integration.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--copy", type=pathlib.Path, help="the runner's copy the ticks go to (default: the one beside Ben's file)")
    p.add_argument("--task", help="the one task to release (default: every approved one)")
    p.add_argument("--repo", type=pathlib.Path, default=SPEC.parent, help="the repository the work orders' checkouts are in")
    p.add_argument("--together", action="store_true", help="release every chosen task as one test build, with one set of checks")
    p.add_argument("--no-browser-tests", action="store_true")
    p.add_argument("--dry-run", action="store_true", help="run only the reads, and say every step it would take")
    p.add_argument("--for-review", action="store_true", help="put every work order waiting on Ben's build review onto the test site")
    args = p.parse_args(argv)
    copy = args.copy or default_copy(args.planner)
    if args.for_review:
        said = review_waiting(args.planner, copy, args.repo, dry_run=args.dry_run, browser=not args.no_browser_tests)
        print("\n".join(said) or "No work order is waiting on a build review.")
        return 1 if any(" failed" in line for line in said) else 0
    tasks, _ = read_planner(args.planner, [copy])
    chosen = [t for t in tasks if t["title"] == args.task] if args.task else plan.approved(tasks)
    runs = [release_together(chosen, repo=args.repo, planner=args.planner, copy=copy, dry_run=args.dry_run,
                             browser=not args.no_browser_tests)] if args.together and len(chosen) > 1 else \
        [release(task, repo=args.repo, planner=args.planner, copy=copy, dry_run=args.dry_run,
                 browser=not args.no_browser_tests) for task in chosen]
    for said in runs:
        print("\n".join(said))
    if not chosen:
        print("No approved work order to release." if not args.task else f"No task {args.task!r}.")
    return 1 if any(failed(said) for said in runs) else 0


if __name__ == "__main__":
    sys.exit(main())
