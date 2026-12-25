"""Tests for settling a conflict that is only in the cards' Exact code sections, in real git with the real card
scripts; only the build's own checks are faked. Run: python3 -m pytest spec"""

import pathlib, subprocess, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import card_code, work_queue, work_release
from build_helpers import exact_code

CARD, PAGE = "spec/cards/planner-Guide.md", "src/planner/guide.ts"
START = "".join(f"export const line{n} = {n}\n" for n in range(12))


def git(cwd, *args):
    return subprocess.run(["git", "-C", str(cwd), *args], check=True, capture_output=True, text=True).stdout


def card(rules, old, new):
    return f"# planner guide.ts\n\n**File:** `{PAGE}`\n**Tests:** none\n\n## Rules\n{rules}\n\n" + card_code.section(old, new)


def commit(folder, rules, old, page, message):
    for path, text in ((CARD, card(rules, old, page)), (PAGE, page)):
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        (folder / path).write_text(text)
    git(folder, "add", "."); git(folder, "commit", "-q", "-m", message)


def two_builds(tmp_path, ours, theirs, our_rules="- a\n- m\n- z\n- ours", their_rules="- theirs\n- a\n- m\n- z"):
    base, work = tmp_path / "origin", tmp_path / "work"
    base.mkdir()
    git(base, "init", "-q", "-b", "integration")
    git(base, "config", "user.name", "Test"); git(base, "config", "user.email", "test@example.invalid")
    page = START.replace("= 6\n", "= 60\n")
    commit(base, "- a\n- m\n- z", START, page, "start")
    git(tmp_path, "clone", "-q", str(base), str(work))
    git(work, "config", "user.name", "Test"); git(work, "config", "user.email", "test@example.invalid")
    git(work, "checkout", "-q", "-b", "task")
    commit(work, our_rules, page, ours(page), "the task's build")
    commit(base, their_rules, page, theirs(page), "another build")
    git(work, "fetch", "-q", "origin", "integration")
    return work


def take_in(work, builds=True):
    said = []

    def run(argv, cwd):
        if any(str(a).endswith("qwen_build.py") for a in argv):   # its own checks need npm: apply the section as it does
            if not builds:
                return 1, "a test failed"
            for name in argv[argv.index(next(a for a in argv if str(a).endswith("qwen_build.py"))) + 1:]:
                code = exact_code(pathlib.Path(name).read_text())
                (work / PAGE).write_text(card_code.apply_exact((work / PAGE).read_text(), code)[0] if "<<<<<<< SEARCH" in code else code)
            return 0, "APPLIED"
        return work_release.run_command(argv, cwd)

    return work_release.take_in_integration(work, run, said, work_release.stepper(said, run, False, work)), said


@pytest.fixture(autouse=True)
def no_queue(monkeypatch):
    seen = []
    monkeypatch.setattr(work_queue, "built", lambda folder, names: seen.append(names) or [])
    return seen


def test_two_builds_of_one_page_keep_both_changes_and_both_rules(tmp_path, no_queue):
    """2026-12-25: the sprint planning build was stuck from 10:29 to after 16:00 on exactly this."""
    work = two_builds(tmp_path, lambda p: p.replace("= 1\n", "= 100\n"), lambda p: p.replace("= 10\n", "= 1000\n"))
    ok, said = take_in(work)
    page, text = (work / PAGE).read_text(), (work / CARD).read_text()
    assert ok and "= 100\n" in page and "= 1000\n" in page
    assert "- ours" in text and "- theirs" in text and text.count(card_code.HEADING) == 1
    before = git(work, "show", f"origin/integration:{PAGE}")
    assert card_code.apply_exact(before, exact_code(text))[0] == page   # the section is what this branch adds
    assert git(work, "status", "--porcelain") == "" and git(work, "merge-base", "HEAD", "origin/integration") == git(work, "rev-parse", "origin/integration")
    assert no_queue == [["planner-Guide.md"]] and "only the cards' Exact code sections conflicted" in said[-1]


@pytest.mark.parametrize("ours, theirs, rules", [
    (lambda p: p.replace("= 1\n", "= 100\n"), lambda p: p.replace("= 1\n", "= 200\n"), {}),
    (lambda p: p.replace("= 1\n", "= 100\n"), lambda p: p.replace("= 10\n", "= 1000\n"),
     {"our_rules": "- a\n- ours\n- z", "their_rules": "- a\n- theirs\n- z"})], ids=["the page clashes", "the rules clash"])
def test_a_real_clash_still_stops_and_the_branch_can_be_put_back(tmp_path, ours, theirs, rules):
    work = two_builds(tmp_path, ours, theirs, **rules)
    head = git(work, "rev-parse", "HEAD")
    ok, _ = take_in(work)
    git(work, "merge", "--abort")
    assert not ok and git(work, "rev-parse", "HEAD") == head and git(work, "status", "--porcelain") == ""


def test_a_rebuild_that_fails_puts_the_branch_back_as_it_was_and_says_why(tmp_path):
    work = two_builds(tmp_path, lambda p: p.replace("= 1\n", "= 100\n"), lambda p: p.replace("= 10\n", "= 1000\n"))
    head = git(work, "rev-parse", "HEAD")
    ok, said = take_in(work, builds=False)
    assert not ok and git(work, "rev-parse", "HEAD") == head and git(work, "status", "--porcelain") == ""
    assert "a test failed" in said[-1]


def test_a_checkout_with_uncommitted_work_is_never_settled_so_nothing_there_is_lost(tmp_path):
    work = two_builds(tmp_path, lambda p: p.replace("= 1\n", "= 100\n"), lambda p: p.replace("= 10\n", "= 1000\n"))
    (work / "notes.txt").write_text("not committed")
    ok, _ = take_in(work)
    assert not ok and (work / "notes.txt").read_text() == "not committed"
