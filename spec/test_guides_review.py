"""Tests for the guides review of a release, with a real git repository and a faked Claude. Run: python3 -m pytest spec"""

import pathlib, subprocess, sys
from types import SimpleNamespace

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import guides_review


class Claude:
    def __init__(self, *replies):
        self.replies, self.jobs = list(replies), []

    def __call__(self, name):
        assert name == "claude"
        return self

    def run(self, job):
        self.jobs.append(job)
        reply = self.replies.pop(0)
        return SimpleNamespace(passed=reply is not None, output=reply or "no reply")


@pytest.fixture
def repo(tmp_path):
    def git(*args):
        subprocess.run(["git", "-C", str(tmp_path), "-c", "user.name=t", "-c", "user.email=t@example.com", *args], check=True, capture_output=True)

    def commit(name, text):
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        git("add", "-A")
        git("commit", "-qm", name)
    git("init", "-q")
    commit("src/a.ts", "old\n")
    commit("public/p.txt", "p\n")
    git("update-ref", "refs/remotes/origin/integration", "HEAD")
    commit("src/a.ts", "new button\n")
    return SimpleNamespace(at=tmp_path, commit=commit)


def test_the_reviewer_reads_the_change_and_may_not_edit(repo):
    claude = Claude("Nothing to fix.")
    assert guides_review.review(repo.at, claude) == (True, "Nothing to fix.")
    job = claude.jobs[0]
    assert "+new button" in job.prompt and "src/a.ts" in job.prompt and job.role == "review" and job.folder == repo.at


def test_what_it_finds_is_kept_until_the_app_changes(repo):
    claude = Claude("- `src/a.ts:1`: wrong", "`Nothing to fix.`")
    assert guides_review.review(repo.at, claude) == (False, "- `src/a.ts:1`: wrong")
    repo.commit("spec/b.py", "x\n")
    assert guides_review.review(repo.at, claude) == (False, "- `src/a.ts:1`: wrong") and len(claude.jobs) == 1
    repo.commit("src/a.ts", "put right\n")
    assert guides_review.review(repo.at, claude) == (True, "Nothing to fix.") and len(claude.jobs) == 2


def test_a_review_that_could_not_run_is_not_kept_and_is_never_a_pass(repo):
    claude = Claude(None, "Nothing to fix.")
    clean, why = guides_review.review(repo.at, claude)
    assert not clean and why.startswith("the review could not run")
    assert guides_review.review(repo.at, claude)[0]
