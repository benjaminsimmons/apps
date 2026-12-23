"""Tests for a checkout per work order: a real git repository in a temporary folder, no network, no model."""

import pathlib, subprocess, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_branch

ONE, TWO = "Planner: show the copy-merged line in Settings", "Kitchen: a recipe box!"


def git(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, text=True, check=True).stdout.strip()


@pytest.fixture
def repo(tmp_path):
    folder = tmp_path / "apps"
    folder.mkdir()
    git(folder, "init", "-q", "-b", "integration")
    git(folder, "config", "user.name", "Test")
    git(folder, "config", "user.email", "test@example.invalid")
    (folder / "README.md").write_text("apps\n")
    git(folder, "add", ".")
    git(folder, "commit", "-q", "-m", "start")
    return folder


def test_a_branch_is_named_for_the_task_in_plain_words():
    assert work_branch.branch_for({"title": ONE}) == "work-planner-show-the-copy-merged-line-in-settings"
    assert work_branch.branch_for({"title": TWO}) == "work-kitchen-a-recipe-box"
    assert len(work_branch.branch_for({"title": "x " * 80})) <= 60


def test_each_work_order_gets_its_own_checkout_on_its_own_branch_made_once(repo):
    set_up = []
    one = work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=set_up.append)
    two = work_branch.checkout_for({"title": TWO}, repo, base="integration", setup=set_up.append)
    assert one != two and one.parent == two.parent == repo / ".claude" / "worktrees"
    assert git(one, "branch", "--show-current") == "work-planner-show-the-copy-merged-line-in-settings"
    assert git(two, "branch", "--show-current") == "work-kitchen-a-recipe-box"
    assert work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=set_up.append) == one
    assert set_up == [one, two]                                       # npm ci once per new checkout, not each pass
    assert git(repo, "branch", "--show-current") == "integration"     # the runner's own checkout never moves


def test_a_branch_left_from_before_is_checked_out_again_not_made_anew(repo):
    git(repo, "branch", "work-kitchen-a-recipe-box")
    path = work_branch.checkout_for({"title": TWO}, repo, base="integration", setup=lambda p: None)
    assert git(path, "branch", "--show-current") == "work-kitchen-a-recipe-box"


def test_a_step_is_committed_on_the_work_orders_branch_naming_its_task(repo):
    path = work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=lambda p: None)
    (path / "spec").mkdir()
    (path / "spec/new.md").write_text("card\n")
    sha = work_branch.commit(path, ONE, "build by qwen, round 1")
    assert sha and git(path, "log", "-1", "--format=%s") == f"{ONE}: build by qwen, round 1"
    assert f"Planner task: {ONE}" in git(path, "log", "-1", "--format=%B")
    assert git(repo, "log", "-1", "--format=%s") == "start"          # nothing lands on the runner's own branch
    assert work_branch.commit(path, ONE, "nothing changed") is None


def test_reset_drops_a_failed_steps_edits_and_new_files_but_keeps_commits_and_ignored_files(repo):
    (repo / ".gitignore").write_text("node_modules/\n")
    git(repo, "add", ".")
    git(repo, "commit", "-q", "-m", "ignore")
    (repo / "node_modules").mkdir()
    (repo / "node_modules" / "kept.js").write_text("installed\n")
    (repo / "README.md").write_text("changed by a failed step\n")
    (repo / "src").mkdir()
    (repo / "src" / "new.ts").write_text("made by a failed step\n")
    work_branch.reset(repo)
    assert (repo / "README.md").read_text() == "apps\n" and not (repo / "src").exists()
    assert (repo / "node_modules" / "kept.js").exists() and git(repo, "status", "--porcelain") == ""
    assert git(repo, "log", "-1", "--format=%s") == "ignore"


def test_a_commit_leaves_out_python_cache_files_even_with_no_gitignore_line(repo):
    (repo / "spec" / "__pycache__").mkdir(parents=True)
    (repo / "spec" / "__pycache__" / "build_helpers.cpython-315.pyc").write_bytes(b"\x00cache")
    (repo / "spec" / "stray.pyc").write_bytes(b"\x00cache")
    (repo / "notes.md").write_text("a real change\n")
    assert work_branch.commit(repo, ONE, "build by claude, round 1")
    tracked = git(repo, "ls-files").splitlines()
    assert "notes.md" in tracked and not [f for f in tracked if f.endswith(".pyc") or "__pycache__" in f]


def test_a_checkout_with_only_python_cache_files_changed_has_nothing_to_commit(repo):
    (repo / "x.pyc").write_bytes(b"\x00")
    assert work_branch.commit(repo, ONE, "nothing real") is None


def test_the_repository_ignores_python_cache_folders():
    ignore = (pathlib.Path(__file__).resolve().parent.parent / ".gitignore").read_text().splitlines()
    assert "__pycache__/" in ignore and "*.pyc" in ignore


GOOD = "# a\n\n**File:** `src/a.ts`\n**Tests:** `tests/a.test.ts`\n"
BAD = "# b\n\n**File:** `src/b.ts`\n**Tests:** `tests/b.test.ts`\n"


def test_a_failed_multi_card_build_keeps_the_cards_that_built_and_drops_the_rest(repo):
    for path, text in {"spec/cards/a.md": GOOD, "spec/cards/b.md": BAD, "src/a.ts": "export const a = 1\n",
                       "tests/a.test.ts": "a test\n", "src/b.ts": "broken\n", "tests/b.test.ts": "b test\n"}.items():
        (repo / path).parent.mkdir(parents=True, exist_ok=True)
        (repo / path).write_text(text)
    line = {"passed": False, "checks": {"build a.md": True, "build b.md": False}}
    sha = work_branch.keep_built(repo, ONE, line)
    work_branch.reset(repo)
    assert sha and git(repo, "log", "-1", "--format=%B").startswith(f"{ONE}: kept the cards that built: a.md")
    assert sorted(git(repo, "show", "--name-only", "--format=", "HEAD").split()) == ["spec/cards/a.md", "src/a.ts", "tests/a.test.ts"]
    assert not (repo / "src/b.ts").exists() and not (repo / "spec/cards/b.md").exists()


def test_a_failed_build_with_no_card_that_built_keeps_nothing(repo):
    assert work_branch.keep_built(repo, ONE, {"passed": False, "checks": {"build b.md": False}}) is None
    assert work_branch.keep_built(repo, ONE, {"passed": False, "checks": {"claude replied": True}}) is None


def test_a_work_orders_checkout_runs_the_runners_current_scripts(repo):
    """"Build queue: a work order's checks use the runner's current scripts": a long-lived work order's checkout
    gets the runner's spec/ Python before each step, committed on its branch; its cards and src/ are left alone."""
    (repo / "spec/agents").mkdir(parents=True)
    (repo / "spec/provenance.py").write_text("old check\n")
    (repo / "spec/agents/qwen.py").write_text("old adapter\n")
    (repo / "spec/cards").mkdir()
    (repo / "spec/cards/a.md").write_text("card as branched\n")
    git(repo, "add", ".")
    git(repo, "commit", "-q", "-m", "scripts")
    work = work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=lambda p: None)
    (repo / "spec/provenance.py").write_text("new check\n")      # the runner's own checkout moves on
    (repo / "spec/agents/qwen.py").write_text("new adapter\n")
    (repo / "spec/cards/a.md").write_text("card changed on integration\n")
    assert work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=lambda p: None, scripts_from=repo) == work
    assert (work / "spec/provenance.py").read_text() == "new check\n" and (work / "spec/agents/qwen.py").read_text() == "new adapter\n"
    assert (work / "spec/cards/a.md").read_text() == "card as branched\n"
    assert git(work, "status", "--porcelain") == "" and "the runner's current spec/ scripts" in git(work, "log", "-1", "--format=%s")


def test_a_script_the_work_order_changed_itself_is_kept(repo):
    (repo / "spec").mkdir(exist_ok=True)
    (repo / "spec/work_order.py").write_text("as branched\n")
    git(repo, "add", ".")
    git(repo, "commit", "-q", "-m", "scripts")
    work = work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=lambda p: None)
    (work / "spec/work_order.py").write_text("the work order's own change\n")
    git(work, "commit", "-qam", "own change")
    (repo / "spec/work_order.py").write_text("the runner's\n")
    work_branch.checkout_for({"title": ONE}, repo, base="integration", setup=lambda p: None, scripts_from=repo)
    assert (work / "spec/work_order.py").read_text() == "the work order's own change\n"
