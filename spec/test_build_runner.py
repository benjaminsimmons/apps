"""Tests for the build runner: exact code, builds that cannot pass, kept files, restarts and exports.
Run: python3 -m pytest spec"""

import json, os, pathlib, signal, subprocess, sys, time

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_helpers as helpers
import card_code
import qwen_build
import run_queue

CARD = "# a\n\n**File:** `src/a.ts`\n**Tests:** `tests/a.test.ts`\n**Depends on:** {deps}\n\n## Rules\n- **one**: a rule.\n"
EDIT = "<<<<<<< SEARCH\n{}\n=======\n{}\n>>>>>>> REPLACE\n"


def exact(body, fence="```"):
    return f"\n## Exact code\nApplied by the runner.\n\n{fence}ts\n{body}{fence}\n"


@pytest.fixture
def repo(tmp_path, monkeypatch):
    for d in ("src", "tests", "spec/cards"):
        (tmp_path / d).mkdir(parents=True)
    (tmp_path / "tests/a.test.ts").write_text("test\n")
    (tmp_path / "src/a.ts").write_text("old\n")
    monkeypatch.setattr(qwen_build, "ROOT", tmp_path)
    monkeypatch.setattr(qwen_build, "LOG", tmp_path / "spec/runs.jsonl")
    monkeypatch.setattr(qwen_build, "run", lambda cmd, limit=180: (True, ""))
    # A version fails with its own text as the failure, so two different versions fail differently.
    monkeypatch.setattr(qwen_build, "check", lambda target, tests: [] if "good" in (code := (tmp_path / target).read_text()) else ["TESTS FAILED:\n" + code])
    monkeypatch.setattr(qwen_build, "ask", lambda messages: pytest.fail("the model was asked"))
    return tmp_path


def card(repo, extra="", deps="none"):
    p = repo / "spec/cards/a.md"
    p.write_text(CARD.format(deps=deps) + extra)
    return p


def log(repo):
    return [json.loads(l) for l in (repo / "spec/runs.jsonl").read_text().splitlines()]


def model(monkeypatch, *replies, tokens=None):
    """The model answers with each reply in turn (the last one again after that); returns the prompts it was sent."""
    sent = []

    def ask(messages):
        sent.append(messages[1]["content"])
        text = "".join(m["content"] for m in messages)
        return replies[min(len(sent), len(replies)) - 1], tokens or helpers.token_estimate(text), 10
    monkeypatch.setattr(qwen_build, "ask", ask)
    return sent


# Exact code

def test_exact_code_is_the_whole_fenced_block_even_when_it_holds_fences():
    assert helpers.exact_code("# a\n" + exact("x = `\n```\n`\n", "````")) == "x = `\n```\n`\n"
    assert helpers.exact_code("# a\n## Shape\n```ts\nx\n```\n") is None


def test_exact_edits_apply_once_and_are_then_already_there():
    edits = EDIT.format("import a", "import a\nimport b") + EDIT.format("gone\n", "")
    new, problems = helpers.apply_exact("import a\ngone\nx\n", edits)
    assert (new, problems) == ("import a\nimport b\nx\n", [])
    assert helpers.apply_exact(new, edits) == (new, [])


def test_exact_edits_that_do_not_fit_or_are_badly_written_are_reported():
    assert "not found" in helpers.apply_exact("x\n", EDIT.format("nope", "y"))[1][0]
    assert helpers.apply_exact(None, EDIT.format("x", "y"))[1]
    assert helpers.apply_exact("x\n", "<<<<<<< SEARCH\nx\n>>>>>>> REPLACE\n")[1]


def test_a_card_with_exact_edits_builds_without_the_model(repo):
    assert qwen_build.build(card(repo, exact(EDIT.format("old", "good")))) == 0
    assert (repo / "src/a.ts").read_text() == "good\n"
    assert (log(repo)[-1]["by"], log(repo)[-1]["passed"]) == ("card", True)


def test_a_card_with_a_whole_new_file_builds_without_the_model(repo):
    (repo / "src/a.ts").unlink()
    assert qwen_build.build(card(repo, exact("good file\n"))) == 0
    assert (repo / "src/a.ts").read_text() == "good file\n"


def test_exact_code_that_fails_puts_the_old_file_back_and_never_asks_the_model(repo):
    assert qwen_build.build(card(repo, exact(EDIT.format("old", "bad")))) == 1
    assert (repo / "src/a.ts").read_text() == "old\n"
    (repo / "src/a.ts").unlink()
    assert qwen_build.build(card(repo, exact("bad\n"))) == 1
    assert not (repo / "src/a.ts").exists()


# Builds that cannot pass

def test_a_prompt_too_big_for_the_model_is_refused_before_asking(repo, capsys):
    assert qwen_build.build(card(repo, "x" * 4 * qwen_build.CONTEXT)) == 1
    assert "too big" in capsys.readouterr().out


def test_a_prompt_the_model_cut_off_stops_the_build(repo, monkeypatch, capsys):
    sent = model(monkeypatch, EDIT.format("old", "bad"), tokens=100)
    assert qwen_build.build(card(repo, "x" * 40000)) == 1
    assert len(sent) == 1 and "cut off" in capsys.readouterr().out


def test_the_same_failed_version_twice_hands_off(repo, monkeypatch, capsys):
    sent = model(monkeypatch, "```ts\nbad\n```")
    assert qwen_build.build(card(repo)) == qwen_build.HANDED_OFF
    assert len(sent) == 2 and "HANDED OFF" in capsys.readouterr().out


def test_a_failed_model_build_puts_the_old_file_back(repo, monkeypatch):
    model(monkeypatch, EDIT.format("old", "bad"), EDIT.format("bad", "worse"), EDIT.format("worse", "worst"))
    assert qwen_build.build(card(repo), attempts=3) == qwen_build.HANDED_OFF
    assert (repo / "src/a.ts").read_text() == "old\n"


def test_a_stopped_build_puts_the_old_file_back(repo, monkeypatch):
    def stopped(target, tests):
        raise SystemExit(143)
    model(monkeypatch, EDIT.format("old", "bad"))
    monkeypatch.setattr(qwen_build, "check", stopped)
    with pytest.raises(SystemExit):
        qwen_build.build(card(repo))
    assert (repo / "src/a.ts").read_text() == "old\n"


# Exports only

def test_the_model_gets_exports_first_and_full_code_after_two_failures(repo, monkeypatch):
    (repo / "src/b.ts").write_text("export const b = () => SECRET_BODY\n")
    monkeypatch.setattr(qwen_build, "exports_of", lambda deps: {"src/b.ts": "export declare const b: () => string;"})
    sent = model(monkeypatch, EDIT.format("old", "bad"), EDIT.format("bad", "worse"), EDIT.format("worse", "good"))
    assert qwen_build.build(card(repo, deps="`src/b.ts`")) == 0
    assert ["SECRET_BODY" in s for s in sent] == [False, False, True]
    assert "export declare const b" in sent[0]


def test_a_stylesheet_card_always_gets_full_code(repo, monkeypatch):
    (repo / "src/b.tsx").write_text("className='SECRET_BODY'\n")
    p = card(repo, deps="`src/b.tsx`")
    p.write_text(p.read_text().replace("src/a.ts", "src/a.css"))
    sent = model(monkeypatch, "```css\ngood\n```")
    assert qwen_build.build(p) == 0
    assert "SECRET_BODY" in sent[0]


# The queue

def test_a_kept_file_has_its_own_exit_code(repo):
    p = card(repo)
    (repo / "src/a.ts").write_text("good\n")
    (repo / "spec/runs.jsonl").write_text(json.dumps({"file": "src/a.ts", "passed": True, "hash": helpers.file_hash(b"good\n")}) + "\n")
    assert qwen_build.build(p) == qwen_build.KEPT


def test_a_kept_file_is_shown_unless_only_its_tests_changed():
    assert run_queue.outcome(qwen_build.KEPT, {"card": "1"}, "2")[0] == "kept"
    assert run_queue.outcome(qwen_build.KEPT, {}, "2")[0] == "kept"
    assert run_queue.outcome(qwen_build.KEPT, {"card": "2"}, "2")[0] == "passed"
    assert [run_queue.outcome(c, {}, "2")[0] for c in (0, 1, 2)] == ["passed", "failed", "failed"]


def test_the_status_names_kept_files_and_cards_missing_from_the_queue():
    state = {"a.md": {"result": "kept", "note": "kept old file"}, "b.md": {"result": "passed"}}
    lines = run_queue.status_lines(state, ["a.md", "b.md", "a.md"], [], idle=True)
    assert lines[1] == "Cards: kept 1, passed 1" and lines[-1] == "IDLE"
    assert sum("a.md" in l for l in lines) == 1
    lines = run_queue.status_lines(state, ["a.md", "b.md"], ["new.md"], idle=True)
    assert any(l.startswith("  failed   new.md") for l in lines) and lines[-1] != "IDLE"


def test_a_depends_on_path_with_a_note_after_it_reads_as_the_plain_path():
    text = CARD.format(deps="`src/b.ts` (a type only), `src/c.ts`, src/d.ts (types, and a helper)")
    assert helpers.card_fields(text)[2] == ["src/b.ts", "src/c.ts", "src/d.ts"]
    assert helpers.card_fields(CARD.format(deps="none"))[2] == []
    assert helpers.card_fields(CARD.format(deps="`src/b.ts`, `src/c.ts`"))[2] == ["src/b.ts", "src/c.ts"]


def test_a_card_waiting_for_a_file_no_card_makes_is_named_and_the_queue_is_not_complete():
    assert run_queue.unmade(["src/b.ts", "src/x.ts"], {"b.md": "src/b.ts"}) == ["src/x.ts"]
    assert run_queue.unmade(["src/b.ts"], {"b.md": "src/b.ts"}) == []
    state = {"a.md": {"result": "waiting", "note": "needs src/x.ts; no card in spec/queue.txt makes src/x.ts", "unmade": ["src/x.ts"]},
             "b.md": {"result": "passed"}}
    lines = run_queue.status_lines(state, ["a.md", "b.md"], [], idle=True)
    assert lines[-1] == "NOT COMPLETE" and any("no card in spec/queue.txt makes" in l for l in lines)
    state["a.md"] = {"result": "waiting", "note": "needs src/b.ts"}
    assert run_queue.status_lines(state, ["a.md", "b.md"], [], idle=True)[-1] == "IDLE"


def test_a_build_is_stopped_when_its_card_changes(tmp_path):
    prints = iter(["1", "1", "2"])
    t0 = time.time()
    code, out = run_queue.watch([sys.executable, "-c", "import time; print('hi', flush=True); time.sleep(60)"], "1",
                                lambda: next(prints, "2"), every=0.2)
    assert code is None and time.time() - t0 < 10
    code, out = run_queue.watch([sys.executable, "-c", "print('done')"], "1", lambda: "1", every=0.2)
    assert (code, out) == (0, ["done"])


def test_provenance_counts_the_last_version_that_passed(tmp_path):
    import provenance
    entries = [{"file": "src/a.ts", "passed": True, "hash": "aa", "by": "card"}, {"file": "src/a.ts", "passed": False, "hash": "bb"},
               {"file": "src/b.ts", "passed": True, "hash": "cc"}]
    assert provenance.latest_versions([json.dumps(e) for e in entries]) == {"src/a.ts": ("aa", "card"), "src/b.ts": ("cc", "model")}


# Writing a card's exact code from a tested change

def test_a_tested_change_becomes_edits_that_rebuild_it():
    old = "".join(f"line {i}\n" for i in range(40)) + "same\nx\nsame\ny\n"
    new = old.replace("line 5\n", "line five\n").replace("line 30\n", "").replace("same\ny", "same\nadded\ny")
    section = card_code.section(old, new)
    body = helpers.exact_code("# a\n" + section)
    assert body.count("<<<<<<< SEARCH") == 3
    assert helpers.apply_exact(old, body) == (new, []) and helpers.apply_exact(new, body) == (new, [])


def test_a_new_file_or_a_rewrite_goes_in_whole():
    for old in (None, "a\nb\n"):
        new = "x = `\n```\n`\n"
        assert helpers.exact_code("# a\n" + card_code.section(old, new)) == new


def test_the_section_is_replaced_not_added_again():
    once = card_code.with_section("# a\n\n## Rules\nr\n", card_code.section(None, "one\n"))
    twice = card_code.with_section(once, card_code.section(None, "two\n"))
    assert twice.count("## Exact code") == 1 and helpers.exact_code(twice) == "two\n" and "## Rules\nr\n" in twice


# Found by the review of the runner

def test_an_edit_that_only_shortens_code_is_applied():
    edit = EDIT.format("const a = 1\nleak()", "const a = 1")
    assert helpers.apply_exact("const a = 1\nleak()\nx\n", edit) == ("const a = 1\nx\n", [])
    assert helpers.apply_exact("const a = 1\nx\n", edit) == ("const a = 1\nx\n", [])


def test_exact_code_that_cannot_be_read_fails_and_never_goes_to_the_model(repo):
    for bad in ("\n## Exact code \n\n```ts title\ngood\n```\n", "\n## Exact code\n\n```ts\ngood```\n"):
        with pytest.raises(ValueError, match="cannot be read"):
            qwen_build.build(card(repo, bad))
        assert (repo / "src/a.ts").read_text() == "old\n"


def test_a_tested_file_without_a_last_newline_still_makes_a_readable_section():
    assert helpers.exact_code("# a\n" + card_code.section(None, "x")) == "x\n"


def test_two_different_failures_do_not_count_as_one_repeated(repo, monkeypatch):
    model(monkeypatch, *(f"```ts\n{v}\n```" for v in ("bad a", "bad b", "good")))
    assert qwen_build.build(card(repo)) == 0


def test_only_a_build_records_its_card_so_a_kept_card_stays_kept():
    assert run_queue.built_card("passed", {"card": "1"}, "2") == "2"
    for result in ("failed", "kept"):
        prev = {"card": run_queue.built_card(result, {"card": "1"}, "2")}
        assert run_queue.outcome(qwen_build.KEPT, prev, "2")[0] == "kept"


def test_stopping_the_queue_stops_its_build(tmp_path):
    pid = tmp_path / "pid"

    def stopped():
        if pid.exists() and pid.read_text():
            raise SystemExit(143)
        return "1"
    with pytest.raises(SystemExit):
        run_queue.watch([sys.executable, "-c", f"import os, time; open({str(pid)!r}, 'w').write(str(os.getpid())); time.sleep(30)"], "1", stopped, every=0.1)
    with pytest.raises(ProcessLookupError):
        os.kill(int(pid.read_text()), 0)


def test_qwen_gets_three_tries_by_default_then_the_card_goes_on(repo, monkeypatch):
    """"Build queue: Qwen stops after three tries on a card": tries four to eight took 22% of Qwen's time in December
    for 4% of its passes (spec/runs.jsonl), so a third failed try ends Qwen's turn."""
    sent = model(monkeypatch, *(EDIT.format(a, b) for a, b in (("old", "b1"), ("b1", "b2"), ("b2", "b3"), ("b3", "b4"), ("b4", "b5"))))
    assert qwen_build.build(card(repo)) == qwen_build.HANDED_OFF and len(sent) == 3   # handed on, not left failed
    assert qwen_build.ATTEMPTS == 3 and (repo / "src/a.ts").read_text() == "old\n"
