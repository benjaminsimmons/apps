"""What the runner asks each agent, and how it reads the tester's walkthrough. Pure: text in, text out; the runner
reads the cards' text and passes it in."""

import work_decisions, work_order, work_trust

WALKTHROUGH_PARTS = ("What to open", "What to do", "What you should see")
CARD_LIMIT = 8000              # characters of each card's text in the tester's prompt


def cards_of(task):
    """The task's spec card names, one per line of its `specCards`."""
    return [line.strip() for line in (task.get("specCards") or "").splitlines() if line.strip()]


def card_file(name):
    return name if name.endswith(".md") else name + ".md"


def card_path(task, root):
    """The first of the task's cards in spec/cards/, or None when it has none."""
    names = cards_of(task)
    return root / "spec" / "cards" / card_file(names[0]) if names else None


def has_parts(body):
    """True when the walkthrough has all three parts, each named on a line of its own."""
    lines = [line.strip().lstrip("#").strip().rstrip(":").lower() for line in body.splitlines()]
    return all(part.lower() in lines for part in WALKTHROUGH_PARTS)


def about(task):
    cards = ", ".join(cards_of(task)) or "none yet"
    return f"Task: {task['title']}\nNotes: {task.get('notes') or 'none'}\nSpec cards: {cards}\n"


def comments_of(task, round_):
    doc = work_decisions.document(task, "build review", round_)
    latest = work_decisions.decision_on(task, doc) or {}
    return "\n".join(f"- line {c['line']} ({c['text']}): {c['comment']}" for c in latest.get("comments", [])) or "- none"


def latest_body(task, type_):
    doc = work_decisions.latest_round(task, type_)
    return doc["body"] if doc else "none yet"


def evidence(task, cards):
    """The cards' text and the last build or fix's trust-check results, for the tester."""
    texts = "\n\n".join(f"### Card {name}\n{work_trust.trimmed(text, CARD_LIMIT)}" for name, text in (cards or {}).items())
    checks = "\n\n".join(f"### {name}: {'passed' if ok else 'FAILED'}\n{output}"
                         for name, ok, output in work_trust.latest_results(task))
    return f"\nThe cards:\n{texts or 'none could be read'}\n\nThe trust checks of the last build or fix:\n{checks or 'none ran'}\n"


def provenance(task):
    """For Claude building or fixing: how a file under src/ is changed so spec/provenance.py still passes."""
    card = f"spec/cards/{card_file(cards_of(task)[0])}" if cards_of(task) else "spec/cards/<card>.md"
    return (f"\n\nEvery file under src/ is built from its card, never edited by hand: spec/provenance.py checks it. "
            f"Make and test the change in a scratch copy of the repository, write the card's \"Exact code\" there with "
            f"`python3 spec/card_code.py {card}`, then apply it here with `python3 spec/qwen_build.py {card}`, which "
            f"asks no model, and check that `python3 spec/provenance.py` passes.")


def prompt_for(role, task, round_, cards=None, agent=None):
    """The prompt for one role on one task's round. `cards` ({name: text}) goes to the tester; a build or fix by
    Claude also says how to keep provenance."""
    if role in ("build", "fix") and work_order.model_of(agent) == "claude":
        return prompt_for(role, task, round_, cards) + provenance(task)
    head = about(task)
    if role == "cards":
        return (f"{head}\nWrite the spec cards for this task, following spec/STANDARD.md: one card per file, "
                f"each with its rules and its tests. This is round {round_}; Ben approves the cards before any build.")
    if role == "build":
        return f"{head}\nBuild the task from its spec card."
    if role == "fix":
        return (f"{head}\nBen sent the build review of round {round_} back. Fix the build so each comment is "
                f"answered:\n{comments_of(task, round_)}")
    if role == "test":
        parts = "\n".join(f"## {part}" for part in WALKTHROUGH_PARTS)
        return (f"{head}{evidence(task, cards)}\nYou are the tester: a different agent built this. Check the build "
                f"against its cards and the checks above, then write a walkthrough for Ben to try it himself, in "
                f"exactly these three parts, each a heading on its own line:\n{parts}\nWhat to open: the page or "
                f"link. What to do: each thing to press or type, in order. What you should see: what the app shows "
                f"after each.")
    if role == "review":
        return (f"{head}\nWrite the build review for round {round_}, for Ben to approve or send back: what was built, "
                f"what the checks showed, and what to look at.\nThe tester's walkthrough:\n"
                f"{latest_body(task, 'walkthrough')}")
    raise ValueError(f"unknown role {role!r}")
