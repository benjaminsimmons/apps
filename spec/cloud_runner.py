"""The cloud runner: a Claude cloud session runs one task's work order from a GitHub issue while the Mac is off.

    python3 spec/cloud_runner.py --issue <number> [--once] [--trust <login> ...]

Each pass reads the issue, takes its latest trusted work order (spec/cloud_issue.py) and takes the task's next step
through the Mac runner's own work_runner.take_step: the next step (acting on Ben's decisions carried in the block), a
hand-off when the tries ran out, else the agent's run, the trust checks after a build or fix, and the record. In the
cloud Qwen is not there and Claude is this session, so every role whose agent would be `qwen` or `claude` goes to
`claude-cloud`. The tester is never the model that built or last fixed it, which leaves Gemini, and only with GEMINI_API_KEY set; else
the test waits and one comment says so. Each step posts one comment holding the new work order. The Agents settings
are the defaults. It never writes to Drive; the Mac picks the comments up later (spec/cloud-runner.md).
"""

import argparse, json, os, pathlib, subprocess, sys, tempfile

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import agents  # noqa: E402
import cloud_issue, work_decisions, work_order, work_runner  # noqa: E402

ROOT = SPEC.parent
CLOUD = "claude-cloud"
IN_PLACE_OF = {"qwen": CLOUD, "claude": CLOUD}   # who does a role in the cloud, for agents that are not there
MAX_PASSES = 12                                  # passes in one invocation without --once, at most


def cloud_name(name):
    return IN_PLACE_OF.get(name, name)


def cloud_settings():
    """The default Agents settings, with every ladder moved to the agents a cloud session has, each name once."""
    s = work_order.agent_settings(None)
    return {**s, "roles": {r: list(dict.fromkeys(map(cloud_name, ladder))) for r, ladder in s["roles"].items()}}


def cloud_task(order):
    """The task as the runner's pieces read it: its notes, cards and decisions, and its role choices moved to the
    cloud's agents."""
    work = order["work"]
    roles = {r: cloud_name(a) for r, a in (work.get("roles") or {}).items()}
    return {"title": order["task"], "work": {**work, "roles": roles}, **cloud_issue.carried(order)}


def can_run(name):
    """In the cloud only claude-cloud runs, and Gemini when its key is in the environment."""
    return name == CLOUD or (name == "gemini" and bool(os.environ.get("GEMINI_API_KEY")))


def next_text(task, settings):
    """What happens next, in words: the role and its agent, or why nothing runs."""
    role = work_order.next_step(task, settings, act_on_decisions=True)
    if role is None:
        now = work_order.stage(task)
        wanted = work_order.next_role(task, act_on_decisions=True)
        if wanted and work_order.agent_for(wanted, task, settings) is None:
            return f"nothing: no agent is left for the {wanted}, so it waits for Ben"
        return f"nothing ({now})"
    name = work_order.agent_for(role, task, settings)
    why = "Gemini has no key here: set GEMINI_API_KEY in the cloud session" if name == "gemini" else (
        f"{name} is not there in a cloud session")
    return f"{role} by {name}" + ("" if can_run(name) else f", which waits: {why}")


def say_once(issue, post, line, body):
    """Posts the comment unless the issue's latest comment already says the same."""
    if cloud_issue.last_line(issue) != line:
        post(body)


def one_pass(read, post, *, trusted=frozenset(), owner=None, get_agent=None, run_command=None, folder=ROOT):
    """One pass for one issue: {ran, summary, problems, line}. At most one comment is posted."""
    issue = read()
    order = cloud_issue.work_order(issue, trusted, owner)
    problems = order["problems"]
    ignored = f" Ignored {len(problems)} block(s): {'; '.join(problems)}." if problems else ""
    if order["work"] is None:
        line = cloud_issue.one_line(f"No work order on this issue, so nothing runs.{ignored}")
        say_once(issue, post, line, line + "\n")
        return {"ran": False, "summary": line, "problems": problems, "line": None}
    title, task, settings, more = order["task"], cloud_task(order), cloud_settings(), cloud_issue.carried(order)
    if work_decisions.text_moved(task):   # opened again and posted before Planner put its documents back: no brief to work from
        line = cloud_issue.one_line(f"Waiting: the text of its documents is not on this issue. Open the task in Planner, wait for it to come back, and post it again.{ignored}")
        say_once(issue, post, line, cloud_issue.comment_body(title, order["work"], line, more))
        return {"ran": False, "summary": line, "problems": problems, "line": None}
    taken = work_runner.take_step(task, settings, get_agent=get_agent or agents.get, folder=folder,
                                  run=run_command or work_runner.run_command, act_on_decisions=True,
                                  allowed=lambda role: can_run(work_order.agent_for(role, task, settings)))
    if taken is None:
        line = cloud_issue.one_line(f"Stage: {work_order.stage(task)}. Next: {next_text(task, settings)}.{ignored}")
        if work_order.next_step(task, settings, act_on_decisions=True):   # a role with no agent here: said once
            say_once(issue, post, line, cloud_issue.comment_body(title, order["work"], line, more))
        return {"ran": False, "summary": line, "problems": problems, "line": None}
    role, work, log = taken
    work["roles"] = order["work"].get("roles", {})   # Ben's own choices go back as they came
    after = cloud_task({**order, "work": work})
    tried = f" (attempt {log['attempts']})" if "attempts" in log else ""
    summary = cloud_issue.one_line(f"{role} by {log['agent']}: {log['result']}{tried}. Stage now: "
                                   f"{work_order.stage(after)}. Next: {next_text(after, settings)}.{ignored}")
    post(cloud_issue.comment_body(title, work, summary, more))
    return {"ran": True, "summary": summary, "problems": problems, "line": log}


def run_passes(read, post, once, trusted, owner, **hooks):
    """One pass with `once`, else passes until one runs nothing (at most MAX_PASSES): what each pass did."""
    passes = []
    for _ in range(1 if once else MAX_PASSES):
        passes.append(one_pass(read, post, trusted=trusted, owner=owner, **hooks))
        if not passes[-1]["ran"]:
            break
    return passes


def call(args):
    """The one process call: (exit code, stdout, stderr). Tests replace it."""
    done = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
    return done.returncode, done.stdout, done.stderr


def gh(args):
    code, out, err = call(["gh", *args])
    if code != 0:
        raise RuntimeError(f"gh {' '.join(args[:2])} failed: {(err or out).strip()}")
    return out


def gh_read(number):
    return json.loads(gh(["issue", "view", str(number), "--json", "title,body,author,comments"]))


def gh_owner():
    """The repository owner's login: the issue body counts when its author is the owner."""
    return json.loads(gh(["repo", "view", "--json", "owner"]))["owner"]["login"]


def gh_post(number, body):
    with tempfile.TemporaryDirectory() as folder:
        path = pathlib.Path(folder) / "comment.md"
        path.write_text(body)
        gh(["issue", "comment", str(number), "--body-file", str(path)])


def main(argv=None):
    p = argparse.ArgumentParser(description="Run a task's work order from a GitHub issue, in a Claude cloud session.")
    p.add_argument("--issue", type=int, required=True, help="the issue's number: read and commented on with gh")
    p.add_argument("--once", action="store_true", help="run one step and stop")
    p.add_argument("--trust", action="append", default=[], help="also read work orders by this login (repeatable)")
    args = p.parse_args(argv)
    read, post = (lambda: gh_read(args.issue)), (lambda body: gh_post(args.issue, body))
    for done in run_passes(read, post, args.once, frozenset(args.trust), gh_owner()):
        print(done["summary"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
