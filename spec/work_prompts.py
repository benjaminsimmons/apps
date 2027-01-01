"""What the runner asks each agent, and how it reads the tester's walkthrough."""

import document_standards, review_text, work_attachments, work_brief, work_decisions, work_order, work_trust

WALKTHROUGH_PARTS = ("What to open", "What to do", "What you should see")
REVIEW_PARTS = ("Summary", "Recommendation", "Check before you answer", "What was built", "Details")   # read by src/planner/buildReview.ts
WALKED = "the walkthrough matches the screens"   # the check spec/walk_through.py gives the test step


def has_parts(body):
    """True when the walkthrough has all three parts, each named on a line of its own."""
    lines = [line.strip().lstrip("#").strip().rstrip(":").lower() for line in body.splitlines()]
    return all(part.lower() in lines for part in WALKTHROUGH_PARTS)


TESTER = ("You are the tester: a different agent built this. Check the build against the brief and the checks above, then "
          "write a walkthrough for Ben to try it himself, in exactly these three parts, each a heading on its own line:\n"
          + "\n".join(f"## {part}" for part in WALKTHROUGH_PARTS) + "\nWhat to open: the page or link, in one line. What to do: "
          "each thing to press or type, in order, as a numbered list of at most five short steps. What you should see: what "
          "the app shows, in at most three bullets. Planner lays this out for Ben to read on a phone, so keep every line to "
          "one short sentence.")
REVIEWER = ("Write the build review for round {round}, for Ben to approve or send back. Planner lays it out as a short page to "
            "read on a phone, so write exactly these parts, each a heading on its own line:\n"
            + "\n".join(f"## {part}" for part in REVIEW_PARTS) + "\nSummary: at most two plain sentences on what Ben can now do, "
            "with no file names or code. Recommendation: one line starting \"Approve\" or \"Send back\", with the reason. Check "
            "before you answer: at most three bullets, most important first, each one short sentence on something Ben should "
            "look at or decide, such as a gap, a choice made for Ben or something no test covers; write \"None.\" when there is "
            "nothing. What was built: one bullet per file, one sentence each. Details: anything else worth keeping, at most "
            "200 words; it is folded away. Do not repeat the walkthrough or list the checks that passed: Planner shows both. "
            "When its Screenshots part says a line does not match the screens, find out which is wrong: recommend \"Send back\" if it is the app.\n"
            "The tester's walkthrough:\n{walkthrough}")


def sent_back(task, round_):
    """For the tester of a build Ben sent back: what he asked for, so the steps to try cover the fix. "" on the first round."""
    return "" if round_ < 2 else (
        f"\nBen sent round {round_ - 1} of this build back, and it has been changed since. He asked for:\n{comments_of(task, round_ - 1)}\n"
        "Write the walkthrough afresh for this round: its steps try what he asked for first, and then the rest only if there is room.\n")


def walk_failed(task):
    """For the tester writing again after its walkthrough did not match the screens: what the screens showed."""
    tried = work_order.role_steps_since_passing(task, "test")   # the check is stamped just before its step, so only the order counts
    walks = [c for c in work_decisions.work_of(task).get("checks", []) if c["name"] == WALKED]
    return "" if not tried or not walks or walks[-1]["passed"] else (
        f"\nYour last walkthrough was followed in a real browser and did not match:\n{walks[-1]['output']}\nIf the app is right and the "
        "walkthrough was wrong, write it with the names and steps the app really has. If the app is wrong, keep the line as it should work.\n")


def refused(task, role):
    """For whoever writes a document again after the last one was refused before Ben saw it: why."""
    checks = work_decisions.work_of(task).get("checks", [])
    tried = work_order.role_steps_since_passing(task, role)
    why = [c["output"] for c in checks if c["name"] == document_standards.NAME and not c["passed"] and tried and c["at"] == tried[-1]["at"]]
    return f"\n\nYour last reply was refused: {why[-1]}. Write the whole document again with that put right." if why else ""


def review_again(task, round_):
    """For the reviewer of a build Ben sent back: its two extra parts, which come first. "" on the first round."""
    return "" if round_ < 2 else (
        f"\n\nThis is a later round: Ben sent round {round_ - 1} back. He asked for:\n{comments_of(task, round_ - 1)}\n"
        f"So open the review with two more parts, before the others:\n## {review_text.ASKED}\n## {review_text.CHANGED}\n"
        f"{review_text.ASKED}: one bullet for each of his comments, in his order, starting \"Done:\" or \"Not done:\" and then his "
        "point in one short sentence, with the reason when it is not done. Check each in the build itself. "
        f"{review_text.CHANGED}: one plain sentence on what this build does that the last round did not, for the change log everyone "
        "can read, so with no names, personal details, file names or code. Summary covers this round too. Recommend \"Send back\" when a point is not done.")


def about(task, attached=""):
    """The task as every prompt starts: title, notes, its steps when it has any and the files attached to it
     (work_attachments.prompt_lines)."""
    steps = [f"- {s['title']}" + (" (done)" if s.get("done") else "") for s in task.get("steps") or []]
    listed = "Steps:\n" + "".join(line + "\n" for line in steps) if steps else ""
    return f"Task: {task['title']}\nNotes: {task.get('notes') or 'none'}\n{listed}{attached}"


def comments_of(task, round_, type_="build review"):
    doc = work_decisions.document(task, type_, round_)
    latest = work_decisions.decision_on(task, doc) or {}
    return "\n".join(f"- line {c['line']} ({c['text']}): {c['comment']}" if c["line"] else f"- on the whole build: {c['comment']}"
                     for c in latest.get("comments", [])) or "- none"


def latest_body(task, type_):
    doc = work_decisions.latest_round(task, type_)
    return doc["body"] if doc else "none yet"


def evidence(task):
    """The last build or fix's trust-check results, for the tester."""
    checks = "\n\n".join(f"### {name}: {'passed' if ok else 'FAILED'}\n{output}"
                         for name, ok, output in work_trust.latest_results(task))
    return f"\nThe trust checks of the last build or fix:\n{checks or 'none ran'}\n"


READ_ONLY = ("Reply with the document itself, as your answer. Change no files: read the repository and run the checks "
             "if you need to, but never edit, write or delete a file.")


def failed_checks(task, lines=60):
    """The last failed checks of the work order, each with the end of its output: what the last build got wrong."""
    failed = [c for c in (task.get("work") or {}).get("checks", []) if not c.get("passed")]
    return "\n\n".join(f"{c['name']} failed:\n" + "\n".join((c.get("output") or "").splitlines()[-lines:]) for c in failed[-3:])


def work_prompt(role, task, round_, brief, agent, folder, head):
    """The prompt of a step after the brief: the builder gets the brief; whoever fixes, tests or
    reviews also gets the change itself, so nobody has to look for it."""
    if role == "build":
        said = work_brief.build_prompt(brief, failed_checks(task), own_tests_only=work_order.model_of(agent) != "claude")
        if (task.get("work") or {}).get("triedAgainAt") and task.get("notes"):   # the brief was written before Ben added to them
            said += f"\n\n## The task's notes now\nBen pressed Try again after earlier builds failed, and may have added help here:\n\n{task['notes']}"
        return said
    names, diff = work_brief.change(folder) if folder is not None else ([], "")
    made = (f"{head}\nIt was built from this brief:\n\n{work_brief.text_only(brief)}\n\nThe files changed: "
            f"{', '.join(names) or 'none could be read'}\n\nThe change:\n```diff\n{diff}\n```\n")
    if role == "fix":
        return (f"{made}\nBen sent the build review of round {round_} back. Change the code so each comment is answered, and "
                f"add or update the tests for it:\n{comments_of(task, round_)}\n\nChange only "
                "src/, tests/, e2e/ and public/, never spec/, and leave no scratch file behind. Finish when those tests, types and lint pass. " + work_brief.ONLY_CHANGED)
    if role == "test":
        screens = [n for n in names if n.endswith(".tsx") and n.startswith("src/")]
        no_screen = "" if screens else (" No screen changed, so say so under What to open, and have Ben run the tests: `npx vitest run "
                                        + " ".join(n for n in names if n.startswith("tests/")) + "`.")
        return f"{made}{walk_failed(task)}{sent_back(task, round_)}{evidence(task)}\n" + TESTER + no_screen + f"\n{READ_ONLY}"
    return (f"{made}\nFirst read the change against the brief, once. The tests pass, and in the trials they still missed real "
            "mistakes, so look for: a case under Done when that the code gets wrong or no test covers, the wrong thing "
            "saved or shown when something is missing, code written twice, changes the brief did not ask for, and any sentence in "
            "the app's guide, How it works, Settings help or page for AI assistants that the change makes wrong. "
            f"Recommend \"Send back\" for any real mistake, and name it with its file under Check before you answer.\n"
            f"{REVIEWER.format(round=round_, walkthrough=latest_body(task, 'walkthrough'))}{review_again(task, round_)}\n{READ_ONLY}")


def brief_request(task, head):
    """What the brief's author is asked; a brief Ben sent back comes with his comments."""
    old = work_decisions.latest_round(task, "cards")
    said = "" if old is None else (f"\nThe last brief, which was sent back:\n\n{old['body']}\n\nWhat to change in it:\n"
                                   f"{comments_of(task, old['round'], 'cards')}\n")
    return f"{head}{said}\n{work_brief.FORMAT}\n{READ_ONLY}"


def prompt_for(role, task, round_, agent=None, folder=None, drive_roots=None):
    """The prompt for one role on one task's round."""
    if role not in work_order.DEFAULT_ROLES:
        raise ValueError(f"unknown role {role!r}")
    attached = work_attachments.prompt_lines(work_attachments.gather(task, folder, drive_roots)) if folder is not None else ""
    head = about(task, attached)
    asked = brief_request(task, head) if role == "cards" else \
        work_prompt(role, task, round_, work_brief.of(task), agent, folder, head)
    return asked + refused(task, role)
