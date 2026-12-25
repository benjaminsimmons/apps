"""Tests for the build queue passing on a card Qwen handed off: every agent and build faked. Run: python3 -m pytest spec"""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import queue_handoff, run_queue
from agents import contract
from qwen_build import HANDED_OFF, KEPT

CARD = "# kitchen-RecipeBox\n\n**File:** `src/kitchen/RecipeBox.tsx`\n**Tests:** `tests/kitchen-RecipeBox.test.ts`\n"
FAILURE = ["kitchen-RecipeBox.md attempt 2: fail: tests", "expected 2 recipes, got 1",
           "HANDED OFF: tests (the first failure on attempts 1 and 2)"]


class Agent:
    def __init__(self, name, ran, passes=True):
        self.name, self.ran, self.passes = name, ran, passes

    def run(self, job):
        self.ran.append((self.name, job))
        return contract.result(self.name, job, "Built.", [contract.check("replied", self.passes)], 1.0, {"claudeTokens": 900})


def card(tmp_path):
    path = tmp_path / "spec/cards/kitchen-RecipeBox.md"
    path.parent.mkdir(parents=True)
    path.write_text(CARD)
    return path


def test_a_card_qwen_handed_off_goes_to_the_next_agent_on_the_build_ladder_and_is_checked_again(tmp_path):
    ran, rebuilt = [], []
    code, out, by = queue_handoff.hand_on(card(tmp_path), FAILURE, get_agent=lambda n: Agent(n, ran),
                                          rebuild=lambda: rebuilt.append(1) or (KEPT, ["KEPT: it passes"]), low=False)
    assert queue_handoff.NEXT == ["claude"] and [name for name, _ in ran] == ["claude"]
    assert (code, by) == (KEPT, "claude") and rebuilt == [1] and out[-1] == "KEPT: it passes"
    job = ran[0][1]
    assert job.role == "build" and job.cards == [tmp_path / "spec/cards/kitchen-RecipeBox.md"]
    assert pathlib.Path(job.folder) == tmp_path


def test_the_next_agent_is_told_the_card_qwens_failure_and_how_to_keep_provenance(tmp_path):
    ran = []
    queue_handoff.hand_on(card(tmp_path), FAILURE, get_agent=lambda n: Agent(n, ran), rebuild=lambda: (KEPT, []), low=False)
    prompt = ran[0][1].prompt
    assert CARD in prompt and "expected 2 recipes, got 1" in prompt and "handed off" in prompt
    assert "python3 spec/card_code.py spec/cards/kitchen-RecipeBox.md" in prompt and "spec/provenance.py" in prompt


def test_when_the_next_agent_fails_or_the_check_still_fails_the_card_stays_failed_saying_so(tmp_path):
    ran = []
    code, out, by = queue_handoff.hand_on(card(tmp_path), FAILURE, get_agent=lambda n: Agent(n, ran, passes=False),
                                          rebuild=lambda: (KEPT, []), low=False)
    assert (code, by) == (HANDED_OFF, None) and "claude could not build it" in out[-1]
    code, out, by = queue_handoff.hand_on(card(tmp_path.parent / "second"), FAILURE, get_agent=lambda n: Agent(n, []),
                                          rebuild=lambda: (1, ["FAILED after 1 attempt(s)"]), low=False)
    assert (code, by) == (1, None) and out[-1].startswith("FAILED")


def test_while_claude_is_running_low_the_card_waits_for_ben_instead(tmp_path):
    ran = []
    code, out, by = queue_handoff.hand_on(card(tmp_path), FAILURE, get_agent=lambda n: Agent(n, ran),
                                          rebuild=lambda: (KEPT, []), low=True)
    assert ran == [] and (code, by) == (HANDED_OFF, None) and "running low" in out[-1]


def test_the_standard_says_a_card_qwen_hands_off_goes_to_the_next_agent():
    standard = (pathlib.Path(__file__).resolve().parent / "STANDARD.md").read_text()
    assert "hands the card off" in standard and "next agent on the build ladder" in standard


def test_the_queue_passes_on_only_a_handed_off_build_and_asks_whether_claude_is_running_low(monkeypatch, tmp_path):
    seen = []
    monkeypatch.setattr(queue_handoff, "hand_on", lambda path, out, **k: seen.append((path, out, k["low"])) or (0, ["ok"], "claude"))
    monkeypatch.setattr(run_queue.claude_limits, "USAGE", tmp_path / "claude-usage.json")
    assert run_queue.passed_on("card.md", 1, ["FAILED"]) == (1, ["FAILED"], None) and seen == []
    assert run_queue.passed_on("card.md", HANDED_OFF, FAILURE) == (0, ["ok"], "claude")
    assert seen == [("card.md", FAILURE, False)]
    run_queue.claude_limits.record([{"type": "rate_limit_event", "rate_limit_info": {
        "rateLimitType": "five_hour", "utilization": 0.99, "resetsAt": 4102444800}}], tmp_path / "claude-usage.json", 0)
    run_queue.passed_on("card.md", HANDED_OFF, FAILURE)
    assert seen[-1][2] is True


def test_the_next_agent_is_given_the_cards_file_and_tests_and_told_to_read_nothing_else(tmp_path):
    """"Build queue: Claude's build step is sent only the failing card and its errors"."""
    path = card(tmp_path)
    for name, text in (("src/kitchen/RecipeBox.tsx", "export const box = 1\n"), ("tests/kitchen-RecipeBox.test.ts", "it('two recipes')\n")):
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text(text)
    ran = []
    queue_handoff.hand_on(path, FAILURE, get_agent=lambda n: Agent(n, ran), rebuild=lambda: (KEPT, []), low=False)
    prompt = ran[0][1].prompt
    assert "export const box = 1" in prompt and "it('two recipes')" in prompt and "Read no other file" in prompt
