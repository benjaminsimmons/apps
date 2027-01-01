"""Releases integration to main once Ben approves it on Waiting for you ("Build queue: work orders approved on the test
site are queued for release to main, with one approval for the release"; Ben's choices, 2026-12-24).

The queue is every task released on integration (a passed `released` check) with no passed `on main` check. Ben's
approval is `settings.agents.mainReleaseApprovedAt`, counted only when later than the last release to main. The release
is held while any open work order is on the test site for review (a passed `on the test site` check and no `released`
one: waiting for Ben, or sent back), since integration then holds work he has not approved. Released means one pull
request from integration into main, merged, and every queued task given a passed `on main` check in one write.

The runner calls `release_approved` after every pass. Run by hand: python3 spec/main_release.py --planner <Ben's file>
"""

import argparse, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_email  # noqa: E402
from agents import contract  # noqa: E402
from work_files import default_copy, planner_edit, read_planner  # noqa: E402

SPEC = pathlib.Path(__file__).resolve().parent
ON_MAIN = "on main"
MAIN_SITE = "https://benjaminsimmons.github.io/apps/"
ON_TEST = "on the test site"   # as spec/work_release.py names it


def passed(task, name):
    return [c for c in (task.get("work") or {}).get("checks", []) if c["name"] == name and c["passed"]]


def queued(tasks):
    """The tasks released on integration and not yet on main, in the order given."""
    return [t for t in tasks if not t.get("deleted") and passed(t, "released") and not passed(t, ON_MAIN)]


def held(tasks):
    """The titles of open work orders on the test site still waiting for Ben's review, or sent back."""
    return [t["title"] for t in tasks if not t.get("done") and not t.get("deleted") and passed(t, ON_TEST) and not passed(t, "released")]


def approved(settings, tasks):
    """True when Ben's approval is later than the last release to main."""
    at = (settings or {}).get("mainReleaseApprovedAt")
    last = max((c["at"] for t in tasks for c in passed(t, ON_MAIN)), default="")
    return isinstance(at, str) and at > last


def run_command(argv, cwd):
    p = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
    return p.returncode, p.stdout + p.stderr


def release(tasks, settings, *, repo, planner, copy, run=run_command, write_progress=planner_edit, now=contract.now):
    """The lines said. Nothing runs unless Ben approved, something is queued and nothing holds it."""
    waiting = queued(tasks)
    if not approved(settings, tasks):
        return ["release to main: not approved"]
    if not waiting:
        return ["release to main: approved, but no released task waits for main"]
    stop = held(tasks)
    if stop:
        return [f"release to main held: {', '.join(stop)} still on the test site for Ben's review"]
    titles = [t["title"] for t in waiting]
    body = "Approved by Ben on Waiting for you.\n\n" + "\n".join(f"Planner task: {t}" for t in titles)
    code, out = run(["gh", "pr", "create", "--base", "main", "--head", "integration", "--title",
                     f"Release to main: {len(titles)} tasks", "--body", body], repo)
    if code != 0:
        return [f"release to main failed at the pull request: {out.strip()[-500:]}"]
    url = out.strip().splitlines()[-1]
    code, out = run(["gh", "pr", "merge", url, "--merge"], repo)
    if code != 0:
        return [f"release to main failed at the merge of {url}: {out.strip()[-500:]}"]
    at = now()
    calls = [{"call": "setWork", "args": [t["id"], {**t["work"], "checks": [*t["work"]["checks"],
              {"name": ON_MAIN, "passed": True, "at": at, "output": url}]}]} for t in waiting]
    write_progress(calls, pathlib.Path(planner), pathlib.Path(copy))
    return [f"released to main: {len(titles)} tasks, {url}. "
            + release_email.send(f"Released to main: {len(titles)} tasks", titles, url, site=MAIN_SITE)]


def release_approved(planner, copy, repo):
    """For the runner: reads Planner and releases to main if Ben approved it."""
    tasks, settings = read_planner(planner, [copy])
    return release(tasks, settings, repo=repo, planner=planner, copy=copy)


def main(argv=None):
    p = argparse.ArgumentParser(description="Release integration to main once Ben has approved it.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--copy", type=pathlib.Path, help="the copy the on-main checks go to (default: the one beside Ben's file)")
    p.add_argument("--repo", type=pathlib.Path, default=SPEC.parent)
    args = p.parse_args(argv)
    said = release_approved(args.planner, args.copy or default_copy(args.planner), args.repo)
    print("\n".join(said))
    return 1 if said[-1].startswith("release to main failed") else 0


if __name__ == "__main__":
    sys.exit(main())
