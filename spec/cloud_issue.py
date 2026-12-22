"""A task's work order on a GitHub issue, for a runner that cannot reach Drive (a Claude cloud session).

The issue body, and each comment after it, may hold a fenced ```json block holding {"task": <exact title>, "work":
WorkOrder}, and optionally the task's "notes" and "specCards" (text) and Ben's "decisions" (a list), copied from
Planner by whoever posts the issue. The latest good block wins: comments in order after the body, the last good block
in each. Only trusted authors count: a comment by the repository's owner, a member or a collaborator, or by a login
given as trusted; the body when its author is the owner or trusted. A block that is not valid JSON, lacks the task or
the work, names another task, or has an untrusted author is reported, never crashed on. Pure: it reads the issue as
`gh issue view --json title,body,author,comments` gives it, and writes comment text.
"""

import json, re

FENCE = re.compile(r"^```json[ \t]*\n(.*?)^```[ \t]*$", re.S | re.M)
OPTIONAL = {"notes": str, "specCards": str, "decisions": list}   # carried beside the work order, never changed here
TRUSTED_ASSOCIATIONS = ("OWNER", "MEMBER", "COLLABORATOR")


def read_block(raw):
    """(the {task, work, ...optional} it holds, None), or (None, why it is not a work order)."""
    try:
        data = json.loads(raw)
    except ValueError as e:
        return None, f"not valid JSON ({e})"
    if not isinstance(data, dict) or not isinstance(data.get("task"), str) or not data["task"].strip():
        return None, 'it has no "task": the exact title of the task'
    if not isinstance(data.get("work"), dict):
        return None, 'it has no "work" object: the work order'
    wrong = [k for k, kind in OPTIONAL.items() if k in data and not isinstance(data[k], kind)]
    if wrong:
        return None, f"{', '.join(wrong)} has the wrong type"
    return {k: data[k] for k in ("task", "work", *OPTIONAL) if k in data}, None


def counts(item, trusted, owner):
    login = (item.get("author") or {}).get("login")
    return item.get("authorAssociation") in TRUSTED_ASSOCIATIONS or login in trusted or bool(owner and login == owner)


def texts(issue, trusted, owner):
    """(where, text, why it is skipped or None): the body, then each comment in order, with CRLF made LF."""
    items = [("the body", issue), *((f"comment {n}", c) for n, c in enumerate(issue.get("comments") or [], 1))]
    for where, item in items:
        login = (item.get("author") or {}).get("login")
        skip = None if counts(item, trusted, owner) else f"{where}: by {login}, who is not trusted"
        yield where, (item.get("body") or "").replace("\r\n", "\n"), skip


def work_order(issue, trusted=frozenset(), owner=None):
    """{task, work, source, problems, ...optional}: the latest good work order (task and work None if there is none)."""
    found, problems = None, []
    for where, text, skip in texts(issue, trusted, owner):
        raws = FENCE.findall(text)
        if skip and raws:
            problems.append(skip)
            continue
        for k, raw in enumerate(raws, 1):
            order, why = read_block(raw)
            if order and found and order["task"] != found["task"]:
                order, why = None, f"it names another task, {order['task']!r}"
            if why:
                problems.append(f"{where}, block {k}: {why}")
            else:
                found = {**order, "source": where}
    return {"task": None, "work": None, "source": None, **(found or {}), "problems": problems}


def carried(order):
    """The optional fields of a work order, to carry into the next comment."""
    return {k: order[k] for k in OPTIONAL if k in order}


def one_line(text):
    return " ".join(str(text).split())


def comment_body(task, work, summary, more=None):
    """A report comment: one short line for people, then the fenced json block the next runner reads."""
    data = json.dumps({"task": task, "work": work, **(more or {})}, indent=2, ensure_ascii=False)
    return f"{one_line(summary)}\n\n```json\n{data}\n```\n"


def last_line(issue):
    """The first line of the issue's latest comment, or "" when it has none: what the runner said last."""
    comments = issue.get("comments") or []
    return (comments[-1].get("body") or "").strip().splitlines()[0] if comments and comments[-1].get("body") else ""
