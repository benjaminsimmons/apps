"""Tests for the files in a cards document and the cards a work order builds. Pure apart from the folder written."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_cards, work_decisions, work_prompts

CARD = "# planner-copyMergeLine\n\n**File:** `src/planner/CopyMergeLine.tsx`\n\n## Exact code\n\n```tsx\nexport {}\n```\n"
BODY = f"""Two cards for the Settings line.

### File: spec/cards/planner-copyMergeLine.md
````
{CARD}````

### File: tests/planner-copyMergeLine.test.ts
````
import {{ it }} from 'vitest'
````
"""


def task(body=BODY, specCards="planner-copyMerge", answer="approve", by="claude", touches=True):
    t = {"title": "Planner: show the copy-merged line in Settings", "specCards": specCards,
         "work": {"roles": {}, "steps": [], "checks": [], "touchesSavedData": touches,
                  "documents": [{"type": "cards", "round": 1, "body": body, "submittedAt": "t", "by": by}]}}
    if answer:
        t["decisions"] = [{"documentType": "cards", "round": 1, "answer": answer, "at": "2026-12-23T10:00:00Z",
                           "fingerprint": work_decisions.fingerprint(body)}]
    return t


def test_a_cards_document_gives_each_file_whole_even_with_code_fences_inside():
    assert work_cards.files_in(BODY) == [("spec/cards/planner-copyMergeLine.md", CARD),
                                         ("tests/planner-copyMergeLine.test.ts", "import { it } from 'vitest'\n")]


def test_only_cards_and_tests_may_be_written_from_a_document():
    for good in ("spec/cards/planner-a.md", "tests/planner-a.test.ts", "tests/planner-fixtures.ts", "e2e/planner-a.spec.ts"):
        assert work_cards.allowed(good), good
    for bad in ("src/planner/a.ts", "spec/run_queue.py", "spec/cards/../run_queue.py", "/etc/passwd", "tests/a.sh",
                "spec/cards/sub/a.md", ".github/workflows/x.yml"):
        assert not work_cards.allowed(bad), bad


def test_the_cards_step_passes_only_with_files_to_write_and_none_it_may_not():
    assert work_cards.check(BODY)["passed"]
    assert not work_cards.check("Here are the cards, in prose.")["passed"]
    bad = work_cards.check(BODY + "\n### File: src/planner/a.ts\n````\nx\n````\n")
    assert not bad["passed"] and "src/planner/a.ts" in bad["output"]


def test_approved_cards_are_written_into_the_checkout_and_added_to_the_cards_it_builds(tmp_path):
    written = work_cards.write_approved(task(), tmp_path)
    assert written == ["spec/cards/planner-copyMergeLine.md", "tests/planner-copyMergeLine.test.ts"]
    assert (tmp_path / "spec/cards/planner-copyMergeLine.md").read_text() == CARD
    assert work_cards.cards_to_build(task()) == ["planner-copyMerge.md", "planner-copyMergeLine.md"]


def test_cards_waiting_for_ben_or_sent_back_are_not_written(tmp_path):
    for answer in (None, "send back"):
        assert work_cards.write_approved(task(answer=answer), tmp_path) == []
        assert work_cards.cards_to_build(task(answer=answer)) == ["planner-copyMerge.md"]
    assert not (tmp_path / "spec").exists()


def test_with_no_cards_document_the_task_builds_every_card_it_names():
    t = task(specCards="planner-a\nplanner-b.md\n\nplanner-a")
    t["work"]["documents"] = []
    assert work_cards.cards_to_build(t) == ["planner-a.md", "planner-b.md"]


def test_the_cards_prompt_asks_for_the_format_the_runner_reads():
    prompt = work_prompts.prompt_for("cards", task(), 1)
    assert "### File: spec/cards/<card name>.md" in prompt and "````" in prompt


def test_an_approval_of_other_text_does_not_write_the_cards(tmp_path):
    t = task()
    t["decisions"][0]["fingerprint"] = work_decisions.fingerprint("an earlier draft")
    assert work_cards.write_approved(t, tmp_path) == []


def test_screen_tests_and_browser_tests_in_tsx_may_be_written_too():
    for good in ("tests/planner-SettingsCopyLine.test.tsx", "e2e/planner-settings.spec.tsx", "e2e/planner-settings.spec.ts"):
        assert work_cards.allowed(good), good
    for bad in ("src/planner/SettingsPage.tsx", "tests/../src/a.tsx", "tests/a.tsx.md"):
        assert not work_cards.allowed(bad), bad


def test_the_steps_that_write_a_document_are_told_to_reply_with_it_and_change_no_files():
    for role in ("cards", "review"):
        assert work_prompts.READ_ONLY in work_prompts.prompt_for(role, task(), 1), role
    assert work_prompts.READ_ONLY in work_prompts.prompt_for("test", task(), 1, cards={})
    assert work_prompts.READ_ONLY not in work_prompts.prompt_for("build", task(), 1)


def test_the_tester_reads_every_card_the_cards_document_added_not_only_the_named_one(tmp_path):
    """"Build queue: the tester reads every card the cards document added": Gemini once saw one card of six."""
    import work_files
    (tmp_path / "spec/cards").mkdir(parents=True)
    for name in ("planner-copyMerge.md", "planner-copyMergeLine.md"):
        (tmp_path / "spec/cards" / name).write_text(f"# {name}\n")
    found = work_files.read_cards(task(), tmp_path)
    assert sorted(found) == ["planner-copyMerge", "planner-copyMergeLine"]
    assert found["planner-copyMergeLine"] == "# planner-copyMergeLine.md\n"
