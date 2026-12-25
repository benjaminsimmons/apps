"""Tests for keeping the build queue in step with the cards the runner builds. No model runs."""

import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import run_queue, work_queue


def card(folder, name, target):
    test = f"tests/{name}.test.ts"
    (folder / "spec/cards" / f"{name}.md").write_text(f"# {name}\n\n**File:** `{target}`\n**Tests:** `{test}`\n")
    (folder / test).write_text("test")
    (folder / target).write_text("code")


def queue_folder(tmp_path):
    for d in ("spec/cards", "tests", "src/planner"):
        (tmp_path / d).mkdir(parents=True)
    card(tmp_path, "planner-old", "src/planner/old.ts")
    (tmp_path / "spec/queue.txt").write_text("planner-old.md\n")
    work_queue.record_built(tmp_path, "planner-old.md")   # built earlier by the queue itself
    return tmp_path


def status(folder):
    return (folder / "spec/queue-status.txt").read_text().splitlines()


def test_a_card_the_runner_built_goes_into_the_queue_once_and_the_queue_reports_idle(tmp_path):
    folder = queue_folder(tmp_path)
    card(folder, "planner-copyMerge", "src/planner/copyMerge.ts")
    assert work_queue.built(folder, ["planner-copyMerge"]) == ["planner-copyMerge.md"]
    assert work_queue.built(folder, ["planner-copyMerge.md"]) == []          # already queued: not added twice
    assert (folder / "spec/queue.txt").read_text().splitlines() == ["planner-old.md", "planner-copyMerge.md"]
    state = json.loads((folder / "spec/queue_state.json").read_text())
    assert state["planner-copyMerge.md"]["result"] == "passed"
    assert state["planner-copyMerge.md"]["fingerprint"] == run_queue.fingerprint(
        folder / "spec/cards/planner-copyMerge.md", ["tests/planner-copyMerge.test.ts"], root=folder)
    assert status(folder)[-1] == "IDLE"


def test_without_the_runner_adding_it_the_queue_would_say_not_complete(tmp_path):
    folder = queue_folder(tmp_path)
    card(folder, "planner-copyMerge", "src/planner/copyMerge.ts")
    run_queue.write_status(run_queue.load_state(folder / "spec"), run_queue.read_queue(folder / "spec"), idle=True,
                           spec=folder / "spec")
    assert status(folder)[-1] == "NOT COMPLETE"


def test_a_card_whose_tests_changed_since_it_was_built_leaves_the_queue_building(tmp_path):
    folder = queue_folder(tmp_path)
    (folder / "tests/planner-old.test.ts").write_text("changed")
    card(folder, "planner-copyMerge", "src/planner/copyMerge.ts")
    work_queue.built(folder, ["planner-copyMerge"])
    assert status(folder)[-1] == "BUILDING"


def test_a_card_that_is_not_in_spec_cards_is_left_out_of_the_queue(tmp_path):
    folder = queue_folder(tmp_path)
    assert work_queue.built(folder, ["kitchen-Nowhere"]) == []
    assert (folder / "spec/queue.txt").read_text().splitlines() == ["planner-old.md"]


def test_a_fresh_work_checkout_counts_cards_whose_files_match_their_last_build_and_reports_idle(tmp_path):
    """"Build queue: a work order's checkout shows its queue status as IDLE": spec/queue_state.json is not in git, so a
    work order's new checkout has none; a card whose file is the version spec/runs.jsonl shows passing counts as built."""
    from build_helpers import file_hash
    for d in ("spec/cards", "tests", "src/planner"):
        (tmp_path / d).mkdir(parents=True)
    card(tmp_path, "planner-old", "src/planner/old.ts")
    (tmp_path / "spec/queue.txt").write_text("planner-old.md\n")
    (tmp_path / "spec/runs.jsonl").write_text(json.dumps({"file": "src/planner/old.ts", "passed": True, "hash": file_hash(b"code")}) + "\n")
    card(tmp_path, "planner-new", "src/planner/new.ts")
    work_queue.built(tmp_path, ["planner-new"])
    assert status(tmp_path)[-1] == "IDLE"
    card(tmp_path, "planner-changed", "src/planner/changed.ts")
    (tmp_path / "spec/queue.txt").write_text("planner-old.md\nplanner-changed.md\nplanner-new.md\n")
    (tmp_path / "src/planner/changed.ts").write_text("edited by hand")   # no passing build of this version
    work_queue.built(tmp_path, ["planner-new"])
    assert status(tmp_path)[-1] == "BUILDING"
