"""The build queue's hand-off: when Qwen hands a card off (the same first failure on two attempts, exit HANDED_OFF),
spec/run_queue.py gives it to the next agent on the build ladder, which builds it through the card's exact code, then
runs spec/qwen_build.py again, which asks no model and only says whether the file now passes. Gemini replies with text
and writes no files, so while Claude is running low the card stays failed for Ben instead. Pure apart from the agent.
"""

import pathlib

import work_order, work_prompts
from agents import contract
from qwen_build import HANDED_OFF, KEPT

NEXT = [a for a in work_order.DEFAULT_ROLES["build"] if a != "qwen"]   # after Qwen on the build ladder: Claude


def prompt(card_path, failure):
    card_path = pathlib.Path(card_path)
    task = {"title": card_path.stem, "specCards": card_path.name}
    return (f"Qwen handed off this spec card after the same failure on two attempts. Build it.\n\n"
            f"The card, spec/cards/{card_path.name}:\n{card_path.read_text()}\n\nQwen's last failure:\n"
            + "\n".join(failure[-40:]) + work_prompts.provenance(task))


def hand_on(card_path, failure, *, get_agent, rebuild, low):
    """(exit code, output lines, the agent that built it or None). `rebuild()` runs qwen_build.py on the card again."""
    if low:
        return HANDED_OFF, [*failure, "Qwen handed it off and Claude is running low, so it waits for Ben."], None
    card_path, name = pathlib.Path(card_path), NEXT[0]
    job = contract.Job(task=card_path.stem, role="build", prompt=prompt(card_path, failure), cards=[card_path],
                       folder=card_path.parent.parent.parent)
    if not get_agent(name).run(job).passed:
        return HANDED_OFF, [*failure, f"Qwen handed it off and {name} could not build it."], None
    code, out = rebuild()
    return code, out, (name if code in (0, KEPT) else None)
