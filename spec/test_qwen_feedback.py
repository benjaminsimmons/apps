"""Tests for what Qwen is told after a failed attempt, the example file in its prompt, the hand-off after a
repeated failure, and the rules learned from fixes. Every model call and check is faked.
Run: python3 -m pytest spec"""

import json, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_helpers as helpers
import builder_rule
import failure_message as fm
import qwen_build
import run_queue
from agents import contract, qwen
from test_build_runner import EDIT, card, log, model, repo  # noqa: F401  (repo is a fixture)

SAMPLES = pathlib.Path(__file__).resolve().parent / "fixtures" / "qwen-failures"
TWO_TESTS = "TESTS FAILED:\n" + (SAMPLES / "vitest-two-failures.txt").read_text()
SHARED_ERROR = "TESTS FAILED:\n" + (SAMPLES / "vitest-shared-error.txt").read_text()
TYPES = "TYPE ERRORS:\n" + (SAMPLES / "tsc.txt").read_text().strip()
LINT = "LINT ERRORS:\n" + (SAMPLES / "eslint.txt").read_text()
REAL_CHECK = qwen_build.check  # the repo fixture fakes it


def transform_error(where, message):
    """Vitest's report when the code does not compile: one suite-level FAIL and esbuild's error."""
    return ("TESTS FAILED:\n RUN  v5.1.2 /Users/someone/dev/apps\n\n FAIL  tests/a.test.ts [ tests/a.test.ts ]\n"
            f"Error: Transform failed with 1 error:\n/Users/someone/dev/apps/src/a.ts:{where}: ERROR: {message}\n"
            "  Plugin: vite:esbuild\n\n Test Files  1 failed (1)\n")


# The shorter failure message

def test_only_the_first_failing_test_is_shown_with_a_count_of_the_rest():
    text, key = fm.first_failure([TWO_TESTS, TYPES, LINT])
    assert text.startswith("TESTS FAILED:") and "parts: live plans" in text and "'l1', 'l2'" in text
    assert "exercise aiContext > empty" not in text and "'[]'" not in text
    assert "TS2686" not in text and "rules-of-hooks" not in text and "Duration" not in text and "RUN  v5" not in text
    assert "11 other problems remain: 1 more failing test, 5 type errors, 5 lint errors" in text
    assert len(text) <= fm.FAILURE_CHARS + 200
    assert key.startswith("TESTS FAILED: tests/exercise-aiContext.test.ts > exercise aiContext > parts")


def test_tests_that_share_one_error_are_shown_once_without_library_stack_lines():
    text, key = fm.first_failure([SHARED_ERROR])
    assert text.count(" FAIL ") == 3 and "ReferenceError: React is not defined" in text
    assert "ai-answers" not in text and "node_modules" not in text
    assert "1 other problem remains: 1 more failing test" in text
    assert key == "TESTS FAILED: tests/exercise-ExerciseApp.test.tsx > ExerciseApp > pages: ReferenceError: React is not defined (4 failing tests)"


def test_type_and_lint_errors_show_only_their_first_few_lines():
    text, key = fm.first_failure([TYPES, LINT])
    assert "TS2686" in text and "TS6133" in text and "TS2345" in text and "TS2322" not in text
    assert "7 other problems remain: 2 more type errors, 5 lint errors" in text
    assert key == "TYPE ERRORS: src/exercise/ExerciseApp.tsx: error TS2686: 'React' refers to a UMD global, " \
                  "but the current file is a module. Consider adding an import instead. (5 type errors)"
    text, _ = fm.first_failure([LINT])
    assert "rules-of-hooks" in text and "prefer-const" in text and "set-state-in-effect" not in text
    assert "✖" not in text and "2 other problems remain: 2 more lint errors" in text


def test_a_long_first_failure_is_cut_to_the_limit():
    huge = TWO_TESTS.replace('+   "l1",', "\n".join(f'+   "row {i}",' for i in range(2000)))
    assert len(huge) > 20000
    text, _ = fm.first_failure([huge])
    assert len(text) <= fm.FAILURE_CHARS + 200 and "parts: live plans" in text
    assert fm.FAILURE_CHARS < 4000 / 2


def test_the_same_mistake_on_another_line_has_the_same_key():
    moved = TYPES.replace("(232,41)", "(240,5)")
    assert fm.first_failure([moved])[1] == fm.first_failure([TYPES])[1]
    assert fm.first_failure([LINT.replace("232:41", "199:3")])[1] == fm.first_failure([LINT])[1]
    other = TYPES.replace("TS2686", "TS2304", 1)
    assert fm.first_failure([other])[1] != fm.first_failure([TYPES])[1]
    assert fm.first_failure([TWO_TESTS])[1] != fm.first_failure([SHARED_ERROR])[1]


def test_fewer_of_the_same_error_is_progress_not_a_repeat():
    three = "TYPE ERRORS:\n" + "\n".join(f"src/a.ts({n},3): error TS2322: Type 'string' is not assignable to type 'number'." for n in (4, 9, 12))
    two = "\n".join(three.splitlines()[:-1])
    moved = three.replace("(4,3)", "(5,3)")
    assert fm.first_failure([two])[1] != fm.first_failure([three])[1] == fm.first_failure([moved])[1]
    unused = lambda lines: "LINT ERRORS:\n\n/x/src/a.ts\n" + "".join(f"  {n}:7  error  'a' is defined but never used  no-unused-vars\n" for n in lines)
    assert fm.first_failure([unused((3, 8))])[1] != fm.first_failure([unused((3, 8, 20))])[1]
    assert fm.first_failure([unused((4, 9))])[1] == fm.first_failure([unused((3, 8))])[1]


def test_an_error_ending_in_a_colon_is_named_with_its_next_line():
    semicolon, brace = transform_error("3:5", 'Expected ";" but found "}"'), transform_error("9:1", 'Unexpected "}"')
    assert fm.first_failure([semicolon])[1] != fm.first_failure([brace])[1]
    assert fm.first_failure([semicolon])[1] == fm.first_failure([transform_error("7:2", 'Expected ";" but found "}"')])[1]
    assert 'Expected ";"' in fm.first_failure([semicolon])[1] and ":3:5" not in fm.first_failure([semicolon])[1]


def test_a_check_that_ran_too_long_and_reply_problems_are_shown_as_they_are():
    stopped = "TESTS FAILED:\n RUN  v5\nlots of output\nSTOPPED: the check ran for over 180 seconds. The code probably has an endless loop."
    text, key = fm.first_failure([stopped])
    assert "STOPPED: the check ran" in text and "STOPPED" in key
    edits = ["EDIT NOT APPLIED: the SEARCH starting `x` was not found; copy it exactly and make it unique."]
    assert fm.first_failure(edits) == (edits[0], edits[0])


# The passing example

def test_the_example_is_the_smallest_passing_file_of_the_same_kind_nearest_the_target():
    files = {"src/menu/Big.tsx": "x" * 500, "src/menu/Small.tsx": "x" * 100, "src/menu/store.ts": "x" * 10,
             "src/planner/Tiny.tsx": "x" * 5, "src/menu/style.css": "x", "src/menu/Target.tsx": "x"}
    pick = lambda target, fits=lambda path, text: True: helpers.example_file(target, files, fits)
    assert pick("src/menu/Target.tsx")[0] == "src/menu/Small.tsx"
    assert pick("src/menu/Target.tsx", lambda path, text: len(text) < 50)[0] == "src/menu/store.ts"
    assert pick("src/menu/Target.tsx", lambda path, text: len(text) < 8)[0] == "src/planner/Tiny.tsx"
    assert pick("src/other/New.tsx")[0] == "src/menu/Target.tsx"  # the smallest .tsx, when it is not the target
    assert pick("src/menu/a.css")[0] == "src/menu/style.css"
    assert pick("src/x/a.json") is None and pick("src/menu/Target.tsx", lambda path, text: False) is None
    assert helpers.example_file("src/menu/Target.tsx", {"src/menu/Target.tsx": "x"}, lambda path, text: True) is None


def test_the_passing_versions_of_every_file_are_read_from_the_log(tmp_path):
    log_file = tmp_path / "runs.jsonl"
    log_file.write_text("".join(json.dumps(e) + "\n" for e in (
        {"file": "src/a.ts", "passed": True, "hash": "aa"}, {"file": "src/a.ts", "passed": False, "hash": "bb"},
        {"file": "src/b.ts", "passed": True, "hash": "cc"})))
    assert helpers.passing_versions(log_file) == {"src/a.ts": {"aa"}, "src/b.ts": {"cc"}}
    assert helpers.passing_versions(tmp_path / "none.jsonl") == {}


# In a build

def failing_checks(monkeypatch, repo, problems):
    """Every version without "good" in it fails with `problems(code)`."""
    def check(target, tests):
        code = (repo / target).read_text()
        return [] if "good" in code else problems(code)
    monkeypatch.setattr(qwen_build, "check", check)


def passed(repo, f):
    """Logs the file's current version as one that passed its checks."""
    entry = {"file": f, "passed": True, "hash": helpers.file_hash((repo / f).read_bytes())}
    with (repo / "spec/runs.jsonl").open("a") as log_file:
        log_file.write(json.dumps(entry) + "\n")


def test_the_second_prompt_holds_only_the_first_failing_check_trimmed(repo, monkeypatch):
    failing_checks(monkeypatch, repo, lambda code: [TWO_TESTS, TYPES, LINT])
    sent = model(monkeypatch, EDIT.format("old", "bad"), EDIT.format("bad", "good"))
    assert qwen_build.build(card(repo)) == 0
    assert "parts: live plans" in sent[1] and "other problems remain" in sent[1]
    assert "exercise aiContext > empty" not in sent[1] and "TS2686" not in sent[1] and "rules-of-hooks" not in sent[1]


def test_the_prompt_holds_a_passing_file_of_the_same_kind_as_an_example(repo, monkeypatch):
    (repo / "src/b.ts").write_text("export const EXAMPLE_BODY = 1\n")
    (repo / "src/c.ts").write_text("export const NOPASS = 1\n")  # smaller, but this version never passed
    passed(repo, "src/b.ts")
    with (repo / "spec/runs.jsonl").open("a") as f:
        f.write(json.dumps({"file": "src/c.ts", "passed": True, "hash": "an older version"}) + "\n")
    sent = model(monkeypatch, EDIT.format("old", "good"))
    assert qwen_build.build(card(repo)) == 0
    assert "--- src/b.ts (an example" in sent[0] and "EXAMPLE_BODY" in sent[0] and "do not copy" in sent[0]
    assert "NOPASS" not in sent[0] and "--- src/a.ts (an example" not in sent[0]


def test_an_example_too_big_for_the_prompt_is_left_out(repo, monkeypatch):
    (repo / "src/d.ts").write_text("export const BIG_BODY = 1\n" + "x" * 5 * qwen_build.CONTEXT)
    passed(repo, "src/d.ts")
    sent = model(monkeypatch, EDIT.format("old", "good"))
    assert qwen_build.build(card(repo)) == 0
    assert "BIG_BODY" not in sent[0] and "an example" not in sent[0]


def test_the_same_first_failure_twice_hands_off_and_leaves_the_file(repo, monkeypatch, capsys):
    failing_checks(monkeypatch, repo, lambda code: [TWO_TESTS.replace('+   "l1",', f'+   "{code.strip()}",'), LINT])
    sent = model(monkeypatch, EDIT.format("old", "bad one"), EDIT.format("bad one", "bad two"), EDIT.format("bad two", "good"))
    assert qwen_build.build(card(repo)) == qwen_build.HANDED_OFF == 4
    assert len(sent) == 2 and (repo / "src/a.ts").read_text() == "old\n"
    assert [e.get("handed_off") for e in log(repo)] == [None, True]
    out = capsys.readouterr().out.strip().splitlines()
    assert out[-1].startswith("HANDED OFF: TESTS FAILED: tests/exercise-aiContext.test.ts > exercise aiContext > parts")
    assert run_queue.outcome(qwen_build.HANDED_OFF, {}, "2")[0] == "failed"


def test_qwen_reports_a_hand_off_as_a_failed_result(monkeypatch):
    monkeypatch.setattr(qwen, "run_build", lambda card, folder: (qwen_build.HANDED_OFF, "HANDED OFF"))
    result = qwen.Qwen().run(contract.Job(task="t", role="fix", cards=["spec/cards/a.md"]))
    assert result.passed is False and result.log["result"] == "handed off"
    monkeypatch.setattr(qwen, "run_build", lambda card, folder: (1, "failed"))
    assert "result" not in qwen.Qwen().run(contract.Job(task="t", role="fix", cards=["spec/cards/a.md"])).log


def test_two_different_transform_errors_do_not_hand_off(repo, monkeypatch):
    errors = {"bad one": transform_error("3:5", 'Expected ";" but found "}"'), "bad two": transform_error("9:1", 'Unexpected "}"')}
    failing_checks(monkeypatch, repo, lambda code: [errors[code.strip()]])
    sent = model(monkeypatch, EDIT.format("old", "bad one"), EDIT.format("bad one", "bad two"), EDIT.format("bad two", "good"))
    assert qwen_build.build(card(repo)) == 0 and len(sent) == 3


def test_failures_in_turn_hand_off_when_one_comes_back(repo, monkeypatch):
    sent = model(monkeypatch, *(f"```ts\n{v}\n```" for v in ("bad a", "bad b", "bad a", "bad b", "good")))
    assert qwen_build.build(card(repo)) == qwen_build.HANDED_OFF and len(sent) == 3


def test_a_hand_off_prints_every_problem_before_its_last_line(repo, monkeypatch, capsys):
    failing_checks(monkeypatch, repo, lambda code: [TWO_TESTS, TYPES, LINT])
    model(monkeypatch, EDIT.format("old", "bad one"), EDIT.format("bad one", "bad two"))
    assert qwen_build.build(card(repo)) == qwen_build.HANDED_OFF
    out = capsys.readouterr().out
    assert "TS2322" in out and "set-state-in-effect" in out and "exercise aiContext > empty" in out
    assert out.strip().splitlines()[-1].startswith("HANDED OFF: ")


def test_the_nearest_example_too_big_to_fit_gives_way_to_one_that_fits(repo, monkeypatch):
    (repo / "src/sub").mkdir()
    (repo / "src/big.ts").write_text("export const BIG_BODY = 1\n" + "x" * 5 * qwen_build.CONTEXT)
    (repo / "src/sub/small.ts").write_text("export const SMALL_BODY = 1\n")
    passed(repo, "src/big.ts")
    passed(repo, "src/sub/small.ts")
    sent = model(monkeypatch, EDIT.format("old", "good"))
    assert qwen_build.build(card(repo)) == 0
    assert "--- src/sub/small.ts (an example" in sent[0] and "BIG_BODY" not in sent[0]


def test_the_cards_tests_and_dependencies_are_never_the_example(repo, monkeypatch):
    (repo / "src/b.ts").write_text("export const b = 1\n")
    (repo / "src/sub").mkdir()
    (repo / "src/sub/c.ts").write_text("export const OTHER_BODY = 1\n")
    for f in ("src/b.ts", "tests/a.test.ts", "src/sub/c.ts"):
        passed(repo, f)
    monkeypatch.setattr(qwen_build, "exports_of", lambda deps: {})
    sent = model(monkeypatch, EDIT.format("old", "good"))
    assert qwen_build.build(card(repo, deps="`src/b.ts`")) == 0
    assert "--- src/sub/c.ts (an example" in sent[0]
    assert "--- src/b.ts (an example" not in sent[0] and "--- tests/a.test.ts (an example" not in sent[0]


def test_the_checks_keep_the_start_of_long_output(monkeypatch):
    long = " FAIL  tests/a.test.ts > a > FIRST\nAssertionError: first\n" + "x\n" * qwen_build.MAX_ERROR_CHARS + " FAIL  tests/a.test.ts > a > LAST\n"
    lint = "\n/x/src/a.ts\n  1:1  error  FIRST_LINT  prefer-const\n" + "y\n" * qwen_build.MAX_ERROR_CHARS + "  99:1  error  LAST_LINT  prefer-const\n"
    monkeypatch.setattr(qwen_build, "run", lambda cmd, limit=180: (False, long if "vitest" in cmd else lint if "eslint" in cmd else ""))
    problems = REAL_CHECK("src/a.ts", ["tests/a.test.ts"])
    assert [p.splitlines()[0] for p in problems] == ["TESTS FAILED:", "LINT ERRORS:"]
    assert "FIRST" in problems[0] and "LAST" not in problems[0] and "FIRST_LINT" in problems[1] and "LAST_LINT" not in problems[1]
    assert "a > FIRST" in fm.first_failure(problems)[1]


# Rules learned from fixes

def test_a_rule_is_added_once_under_its_heading():
    text = "Rules:\n- one\n\n" + builder_rule.RULES_HEADING + "\n- old rule\n"
    once = builder_rule.add_rule(text, "  Import hooks   by name. ")
    assert once == text + "- Import hooks by name.\n"
    assert builder_rule.add_rule(once, "Import hooks by name.") == once
    assert builder_rule.add_rule("Rules:\n- one\n", "new") == "Rules:\n- one\n\n" + builder_rule.RULES_HEADING + "\n- new\n"
    with pytest.raises(ValueError):
        builder_rule.add_rule(text, "  ")


def test_the_builder_has_the_heading_and_the_command_adds_a_rule(tmp_path, capsys):
    spec = pathlib.Path(__file__).resolve().parent
    assert builder_rule.RULES_HEADING in (spec / "BUILDER.md").read_text()
    assert 'python3 spec/builder_rule.py "<rule>"' in (spec / "agents" / "README.md").read_text()
    builder = tmp_path / "BUILDER.md"
    builder.write_text("Rules:\n- one\n")
    assert builder_rule.main(["Never call React.useState; import useState."], builder) == 0
    assert builder.read_text().endswith(builder_rule.RULES_HEADING + "\n- Never call React.useState; import useState.\n")
    assert builder_rule.main(["Never call React.useState; import useState."], builder) == 0
    assert builder.read_text().count("React.useState") == 1 and "already" in capsys.readouterr().out


def test_a_trivial_file_is_the_example_only_when_nothing_bigger_fits():
    """"Build queue: tidy-up from the AI development run": a three-line file such as src/shared/ids.ts teaches the
    model little, so a file of at least MIN_EXAMPLE_LINES lines is shown before it, wherever it sits."""
    real = "\n".join(f"export const n{i} = {i}" for i in range(helpers.MIN_EXAMPLE_LINES))
    files = {"src/shared/ids.ts": "export const id = () => 1\n", "src/planner/real.ts": real}
    assert helpers.example_file("src/shared/new.ts", files, lambda path, text: True)[0] == "src/planner/real.ts"
    assert helpers.example_file("src/shared/new.ts", files, lambda path, text: len(text) < 50)[0] == "src/shared/ids.ts"
