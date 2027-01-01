"""What the runner asks each agent, and how it reads the tester's walkthrough. Pure: text in, text out; the runner
reads the cards' text and passes it in."""

import pathlib

import review_text, work_attachments, work_brief, work_cards, work_decisions, work_order, work_trust
from build_helpers import card_fields
from work_cards import card_file, cards_of  # noqa: F401  (the runner's other files read them from here)

WALKTHROUGH_PARTS = ("What to open", "What to do", "What you should see")
REVIEW_PARTS = ("Summary", "Recommendation", "Check before you answer", "What was built", "Details")   # read by src/planner/buildReview.ts
CARDS_CHECKED = "Cards checked:"   # the tester's last line, naming every card it checked the build against
WALKED = "the walkthrough matches the screens"   # the check spec/walk_through.py gives the test step
CARD_LIMIT = 8000              # characters of each card's text in the tester's prompt


def card_paths(task, root):
    """Every card the task builds, in spec/cards/ under `root`, in order."""
    return [pathlib.Path(root) / "spec" / "cards" / name for name in work_cards.cards_to_build(task)]


def has_parts(body):
    """True when the walkthrough has all three parts, each named on a line of its own."""
    lines = [line.strip().lstrip("#").strip().rstrip(":").lower() for line in body.splitlines()]
    return all(part.lower() in lines for part in WALKTHROUGH_PARTS)


TESTER = ("You are the tester: a different agent built this. Check the build against {against} and the checks above, then "
          "write a walkthrough for Ben to try it himself, in exactly these three parts, each a heading on its own line:\n"
          + "\n".join(f"## {part}" for part in WALKTHROUGH_PARTS) + "\nWhat to open: the page or link, in one line. What to do: "
          "each thing to press or type, in order, as a numbered list of at most five short steps. What you should see: what "
          "the app shows, in at most three bullets. Planner lays this out for Ben to read on a phone, so keep every line to "
          "one short sentence.{last}")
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
    """The task as every prompt starts: title, notes, its steps when it has any, its spec cards and the files attached
    to it (work_attachments.prompt_lines)."""
    named = "" if work_brief.wanted(task) else f"Spec cards: {', '.join(work_cards.cards_to_build(task)) or 'none yet'}\n"
    steps = [f"- {s['title']}" + (" (done)" if s.get("done") else "") for s in task.get("steps") or []]
    listed = "Steps:\n" + "".join(line + "\n" for line in steps) if steps else ""
    return f"Task: {task['title']}\nNotes: {task.get('notes') or 'none'}\n{listed}{named}{attached}"


def comments_of(task, round_, type_="build review"):
    doc = work_decisions.document(task, type_, round_)
    latest = work_decisions.decision_on(task, doc) or {}
    return "\n".join(f"- line {c['line']} ({c['text']}): {c['comment']}" if c["line"] else f"- on the whole build: {c['comment']}"
                     for c in latest.get("comments", [])) or "- none"


def latest_body(task, type_):
    doc = work_decisions.latest_round(task, type_)
    return doc["body"] if doc else "none yet"


def evidence(task, cards, named=True):
    """The cards' text (unless not `named`) and the last build or fix's trust-check results, for the tester."""
    texts = "\n\n".join(f"### Card {name}\n{work_trust.trimmed(text, CARD_LIMIT)}" for name, text in (cards or {}).items())
    checks = "\n\n".join(f"### {name}: {'passed' if ok else 'FAILED'}\n{output}"
                         for name, ok, output in work_trust.latest_results(task))
    return (f"\nThe cards:\n{texts or 'none could be read'}\n" if named else "") + f"\nThe trust checks of the last build or fix:\n{checks or 'none ran'}\n"


def scope(cards):
    """What the cards build and nothing more, read from each card's File and Tests lines, for the tester: a card's
    purpose may name a page that a later card builds, so the walkthrough goes by the files alone."""
    if not cards:
        return "\nNo card could be read, so describe nothing the build may not have made.\n"
    built = [(name, *card_fields(text)[:2]) for name, text in cards.items()]
    lines = [f"- {name} builds {target or 'no file named'} ({'a screen' if target.endswith('.tsx') else 'logic only, no screen'}), "
             f"checked by {', '.join(tests) or 'no tests named'}" for name, target, tests in built]
    text = ("\nWhat this build makes, and nothing else:\n" + "\n".join(lines) + "\nDescribe only what these files do: "
            "never a page, line or button that no card here builds, even when a card's purpose mentions one.\n")
    if not any(target.endswith(".tsx") for _, target, _ in built):
        unit = " ".join(t for _, _, tests in built for t in tests if t.startswith("tests/"))
        text += (f"No card here builds a screen, so nothing in the app changes yet: say so under What to open. Then "
                 f"have Ben run the tests, `npx vitest run {unit}`, and under What you should see say what each "
                 f"test checks and that they pass.\n")
    return text


def provenance(task):
    """For Claude building or fixing: how a file under src/ is changed so spec/provenance.py still passes."""
    names = work_cards.cards_to_build(task)
    cards = ", ".join(f"spec/cards/{n}" for n in names) or "spec/cards/<card>.md"
    card = f"spec/cards/{names[0]}" if names else "spec/cards/<card>.md"
    return (f"\n\nEvery file under src/ is built from its card, never edited by hand: spec/provenance.py checks it. "
            f"Build every card of this task, in order: {cards}. For each, work here in this checkout: change the card's "
            f"file and test it, then run `python3 spec/card_code.py {card}` (that card's own path), which writes the "
            f"change into the card's \"Exact code\" section and puts the file back, then `python3 spec/qwen_build.py "
            f"{card}`, which applies it, asks no model and records the build. You may write the \"Exact code\" section "
            f"yourself instead of running card_code.py. Make no scratch copy: the runner resets this checkout when "
            f"the step fails. Check that `python3 spec/provenance.py` passes. Never leave a change under src/ that "
            f"qwen_build.py did not make: the runner runs spec/provenance.py after the build and fails the build when "
            f"any file under src/ is not its card's last build.")


def work_of_steps(task):
    """The error a build sent the cards back with, or "" when the cards were not sent back by a build."""
    if not work_order.cards_sent_back_by_build(task):
        return ""
    return task["work"]["steps"][-1]["note"][len(work_order.BACK_TO_CARDS):]


READ_ONLY = ("Reply with the document itself, as your answer. Change no files: read the repository and run the checks "
             "if you need to, but never edit, write or delete a file.")


FILE_LINES = 600   # the most of one file the build context holds


def failed_checks(task, lines=60):
    """The last failed checks of the work order, each with the end of its output: what the last build got wrong."""
    failed = [c for c in (task.get("work") or {}).get("checks", []) if not c.get("passed")]
    return "\n\n".join(f"{c['name']} failed:\n" + "\n".join((c.get("output") or "").splitlines()[-lines:]) for c in failed[-3:])


def build_context(task, folder):
    """For Claude building: each card with its file and its tests as they are now, and the last build's errors, so it
    needs to read nothing else ("Build queue: Claude's build step is sent only the failing card and its errors")."""
    def text(rel):
        path = pathlib.Path(folder) / rel
        if not path.is_file():
            return f"--- {rel}: not written yet ---"
        body = path.read_text().splitlines()
        cut = f"\n(the first {FILE_LINES} of {len(body)} lines)" if len(body) > FILE_LINES else ""
        return f"--- {rel} ---\n```\n" + "\n".join(body[:FILE_LINES]) + f"\n```{cut}"
    parts = []
    for path in card_paths(task, folder):
        if not path.is_file():
            continue
        card = path.read_text()
        target, tests, deps = card_fields(card)
        parts += [f"--- spec/cards/{path.name} ---\n{card}", *(text(f) for f in [target, *tests] if f)]
    errors = failed_checks(task)
    return ("\nEverything this build needs is below: each card, its file and its tests as they are now"
            + (", and the errors of the last build" if errors else "") + ". Read no other file, and search nothing: "
            "if something below is truly missing, read only that one file.\n\n" + "\n\n".join(parts)
            + (f"\n\nThe last build's errors:\n{errors}" if errors else ""))


def brief_prompt(role, task, round_, brief, agent, folder, head):
    """The prompt of a step on a work order built from a brief: the builder gets the brief; whoever fixes, tests or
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
                f"add or update the tests for it:\n{comments_of(task, round_)}\n\nThis work order has no spec cards: edit the "
                "files under src/ directly, and never spec/. Change only src/, tests/, e2e/ and public/, and leave no scratch "
                "file behind. Finish when those tests, types and lint pass. " + work_brief.ONLY_CHANGED)
    if role == "test":
        screens = [n for n in names if n.endswith(".tsx") and n.startswith("src/")]
        no_screen = "" if screens else (" No screen changed, so say so under What to open, and have Ben run the tests: `npx vitest run "
                                        + " ".join(n for n in names if n.startswith("tests/")) + "`.")
        return f"{made}{walk_failed(task)}{sent_back(task, round_)}{evidence(task, None, named=False)}\n" + TESTER.format(against="the brief", last="") + no_screen + f"\n{READ_ONLY}"
    return (f"{made}\nFirst read the change against the brief, once. The tests pass, and in the trials they still missed real "
            "mistakes, so look for: a case under Done when that the code gets wrong or no test covers, the wrong thing "
            "saved or shown when something is missing, code written twice, and changes the brief did not ask for. "
            f"Recommend \"Send back\" for any real mistake, and name it with its file under Check before you answer.\n"
            f"{REVIEWER.format(round=round_, walkthrough=latest_body(task, 'walkthrough'))}{review_again(task, round_)}\n{READ_ONLY}")


def prompt_for(role, task, round_, cards=None, agent=None, folder=None, drive_roots=None):
    """The prompt for one role on one task's round. `cards` ({name: text}) goes to the tester; a build or fix by
    Claude also says how to keep provenance, and a build by Claude gets its cards, files and errors (`folder`)."""
    brief = work_brief.of(task)
    if brief and role != "cards":
        attached = work_attachments.prompt_lines(work_attachments.gather(task, folder, drive_roots)) if folder is not None else ""
        return brief_prompt(role, task, round_, brief, agent, folder, about(task, attached))
    if role in ("build", "fix") and work_order.model_of(agent) == "claude":
        context = build_context(task, folder) if role == "build" and folder is not None else ""
        return prompt_for(role, task, round_, cards, folder=folder, drive_roots=drive_roots) + context + provenance(task)
    attached = work_attachments.prompt_lines(work_attachments.gather(task, folder, drive_roots)) if folder is not None else ""
    head = about(task, attached)
    if role == "cards":
        sent = work_of_steps(task)
        if sent:
            head += (f"\nThe build stopped on the cards of round {round_ - 1}, because of the cards themselves:\n"
                     f"{sent}\nWrite every file again, whole and fixed, as round {round_}; the build uses this round only.\n")
        if work_brief.wanted(task):
            old = work_decisions.latest_round(task, "cards")
            said = "" if old is None else (f"\nThe last brief, which was sent back:\n\n{old['body']}\n\nWhat to change in it:\n"
                                           f"{comments_of(task, old['round'], 'cards')}\n")
            return f"{head}{said}\n{work_brief.FORMAT}\n{READ_ONLY}"
        return (f"{head}\nWrite the spec cards for this task, following spec/STANDARD.md: one card per file, "
                f"each with its rules and its tests. This is round {round_}; Ben approves the cards before any build.\n"
                f"{work_cards.FORMAT}\n{READ_ONLY}")
    if role == "build":
        return f"{head}\nBuild the task from its spec card."
    if role == "fix":
        return (f"{head}\nBen sent the build review of round {round_} back. Fix the build so each comment is "
                f"answered:\n{comments_of(task, round_)}")
    if role == "test":
        last = (f"\nLast, once you have checked the build against each card, a line starting \"{CARDS_CHECKED}\" naming every "
                "card above by its name.")
        return f"{head}{walk_failed(task)}{sent_back(task, round_)}{evidence(task, cards)}{scope(cards)}\n{TESTER.format(against='its cards', last=last)}\n{READ_ONLY}"
    if role == "review":
        return f"{head}\n{REVIEWER.format(round=round_, walkthrough=latest_body(task, 'walkthrough'))}{review_again(task, round_)}\n{READ_ONLY}"
    raise ValueError(f"unknown role {role!r}")
