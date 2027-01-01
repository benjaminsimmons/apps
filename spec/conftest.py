"""Shared test setup for spec/: no test waits on the real browser-test port, which a running build may hold, and no
test asks the real Claude for its usage."""

import pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import browser_port, walk_through, work_brief, work_runner, work_take  # noqa: F401
from agents import claude_limits, contract


@pytest.fixture(autouse=True)
def port_4175_free(monkeypatch):
    """Port 4175 looks free; a test that needs it busy patches work_take.port_free itself."""
    monkeypatch.setattr(browser_port, "port_free", lambda port: True)


@pytest.fixture(autouse=True)
def no_real_claude_usage(monkeypatch):
    """The usage command is never run, so no test writes the Mac's own reading through it."""
    def refuse(argv):
        raise OSError("tests never run the real claude")
    monkeypatch.setattr(claude_limits, "ask_usage", refuse)


@pytest.fixture(autouse=True)
def no_real_review_release(monkeypatch):
    """No runner test pushes or merges a work order onto the test site; a test of it patches publish_reviews itself."""
    monkeypatch.setattr(work_runner, "publish_reviews", lambda planner, copy, folder: [])


@pytest.fixture(autouse=True)
def no_real_main_release(monkeypatch):
    """No runner test releases to main; a test of it patches release_to_main itself."""
    monkeypatch.setattr(work_runner, "release_to_main", lambda planner, copy, folder: [])


@pytest.fixture(autouse=True)
def no_real_walk(monkeypatch):
    """No test opens a browser or asks Gemini to follow a walkthrough; spec/test_walk_through.py fakes both itself."""
    monkeypatch.setattr(walk_through, "try_it", lambda *a: (contract.check(walk_through.NAME, True), "", 0))


@pytest.fixture
def a_build_changes_a_file(monkeypatch):
    """A faked builder changes no real file, so the check on what a build changed is told of one under src/."""
    monkeypatch.setattr(work_brief, "changed_files", lambda folder: ["src/kitchen.ts"])


@pytest.fixture(autouse=True)
def no_real_email(monkeypatch, tmp_path_factory):
    """No test ever emails Ben, on a Mac where the release email is set up."""
    import release_email
    monkeypatch.setattr(release_email, "SETTINGS", tmp_path_factory.getbasetemp() / "not-set-up.json")
