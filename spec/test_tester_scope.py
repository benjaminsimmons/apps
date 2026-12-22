"""Tests that the tester is told what the cards build and nothing more ("Build queue: Gemini's walkthrough describes
only what the card builds"). Pure: prompts only."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_prompts

LOGIC = ("# planner copyMerge.ts\n\n**File:** `src/planner/copyMerge.ts`\n**Tests:** `tests/planner-copyMerge.test.ts`\n\n"
         "## Purpose\nThe words for the line in Settings that says when Claude's copy was last merged in.\n")
SCREEN = ("# planner CopyMergeLine.tsx\n\n**File:** `src/planner/CopyMergeLine.tsx`\n"
          "**Tests:** `e2e/planner-copy-merge.spec.ts`, `tests/planner-CopyMergeLine.test.ts`\n")
TASK = {"title": "Planner: show when Claude's copy was last merged", "specCards": "planner-copyMerge"}


def prompt_to_tester(cards):
    return work_prompts.prompt_for("test", TASK, 1, cards=cards, agent="gemini")


def test_the_testers_prompt_names_each_file_the_cards_build_and_its_tests():
    prompt = prompt_to_tester({"planner-copyMerge": LOGIC})
    assert "planner-copyMerge builds src/planner/copyMerge.ts (logic only, no screen)" in prompt
    assert "tests/planner-copyMerge.test.ts" in prompt
    assert "only what these files do" in prompt


def test_with_no_screen_built_the_walkthrough_says_nothing_in_the_app_changes_yet_and_runs_the_tests():
    prompt = prompt_to_tester({"planner-copyMerge": LOGIC})
    assert "No card here builds a screen" in prompt
    assert "npx vitest run tests/planner-copyMerge.test.ts" in prompt
    assert "a page, line or button that no card here builds" in prompt   # the card's purpose names the Settings line


def test_a_card_that_builds_a_screen_is_named_as_one_and_the_page_may_be_described():
    prompt = prompt_to_tester({"planner-copyMerge": LOGIC, "planner-CopyMergeLine": SCREEN})
    assert "planner-CopyMergeLine builds src/planner/CopyMergeLine.tsx (a screen)" in prompt
    assert "No card here builds a screen" not in prompt


def test_a_card_that_could_not_be_read_leaves_no_scope_to_invent_from():
    prompt = prompt_to_tester({})
    assert "none could be read" in prompt and "describe nothing the build may not have made" in prompt
