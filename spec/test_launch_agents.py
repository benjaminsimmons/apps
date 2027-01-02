"""Tests for the runner's and the watcher's LaunchAgents (scripts/launchd/): the plists, and the install and
uninstall scripts, with launchctl, git and npm faked and a temporary LaunchAgents folder. Nothing is installed.
Run: python3 -m pytest spec"""

import pathlib, plistlib, stat, sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "launchd"))
import launch_agents as la

FAKE_KEY = "fake-gemini-key-for-tests"   # secret-check: allow (made up for the tests)
PLANNER = "/Users/x/My Drive/test-x-planner.json"


@pytest.fixture(autouse=True)
def no_key_in_the_environment(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)


class Rig:
    def __init__(self, tmp_path, key=FAKE_KEY, checkout_exists=False):
        self.home, self.ran, self.slept = tmp_path / "home", [], []
        self.loaded, self.stopping, self.refuse = set(), 0, 0   # launchctl's jobs; checks a job takes to go; loads refused
        self.repo = self.home / "dev/apps"
        self.repo.mkdir(parents=True)
        if key:
            (self.repo / ".env.local").write_text(f"GEMINI_TEST_KEY={key}\n")
        if checkout_exists:
            (self.repo / ".claude/worktrees/runner-service").mkdir(parents=True)

    def run(self, argv, cwd=None):
        self.ran.append(argv)
        if argv[0] != "launchctl":
            return 0, ""
        label = pathlib.Path(argv[-1]).name.removesuffix(".plist")
        if argv[1] == "print":
            if label in self.loaded and self.stopping > 0:
                self.stopping -= 1
                if self.stopping == 0:
                    self.loaded.discard(label)
                return 0, ""
            return (0 if label in self.loaded else 113), ""
        if argv[1] == "bootout" and self.stopping == 0:
            self.loaded.discard(label)
        if argv[1] == "bootstrap":
            if label in self.loaded or self.refuse > 0:
                self.refuse -= 1
                return 5, "Bootstrap failed: 5: Input/output error"
            self.loaded.add(label)
        return 0, ""

    def install(self):
        return la.install(self.places(), PLANNER, run=self.run, sleep=self.slept.append)

    def places(self):
        return la.Places(home=self.home, repo=self.repo, python="/usr/bin/python3", uid=501)

    def agent(self, label):
        return plistlib.loads((self.home / "Library/LaunchAgents" / f"{label}.plist").read_bytes())


def test_the_two_templates_are_valid_plists_naming_the_runner_and_the_watcher_with_no_personal_path_or_key():
    for label, script, every in (("apps.work-runner", "spec/work_runner.py", "5"), ("apps.planner-watch", "spec/planner_watch.py", "60")):
        text = (ROOT / "scripts/launchd" / f"{label}.plist").read_text()
        agent = plistlib.loads(text.encode())
        assert agent["Label"] == label and agent["RunAtLoad"] is True
        assert agent["ProgramArguments"][1] == f"__CHECKOUT__/{script}" and agent["ProgramArguments"][-2:] == ["--every", every]
        assert "/Users/" not in text and "GEMINI" not in text and "@" not in text


def test_install_makes_the_service_checkout_of_integration_writes_both_agents_and_loads_them(tmp_path):
    rig = Rig(tmp_path)
    said = la.install(rig.places(), PLANNER, run=rig.run)
    checkout = str(rig.repo / ".claude/worktrees/runner-service")
    assert rig.ran[:3] == [["git", "-C", str(rig.repo), "fetch", "-q", "origin", "integration"],
                           ["git", "-C", str(rig.repo), "worktree", "add", "--detach", checkout, "origin/integration"],
                           ["npm", "ci", "--no-audit", "--no-fund"]]
    for label in la.LABELS:
        agent = rig.agent(label)
        assert agent["WorkingDirectory"] == checkout and agent["ProgramArguments"][0] == "/usr/bin/python3"
        assert PLANNER in agent["ProgramArguments"] and agent["StandardOutPath"].startswith(str(rig.home / "Library/Logs/apps-runner"))
        assert agent["EnvironmentVariables"]["GEMINI_API_KEY"] == FAKE_KEY
        mode = stat.S_IMODE((rig.home / "Library/LaunchAgents" / f"{label}.plist").stat().st_mode)
        assert mode == 0o600
        assert ["launchctl", "bootstrap", "gui/501", str(rig.home / f"Library/LaunchAgents/{label}.plist")] in rig.ran
    assert rig.agent("apps.work-runner")["ProgramArguments"][4:6] == ["--folder", str(rig.repo)]
    assert rig.agent("apps.planner-watch")["ProgramArguments"][4:6] == ["--folder", str(rig.repo)]
    assert (rig.home / "Library/Logs/apps-runner").is_dir()
    assert FAKE_KEY not in "\n".join(said)


def test_both_agents_may_download_a_drive_file_the_mac_holds_only_a_placeholder_for(tmp_path):
    """Without the key macOS answers a background job's read with "Resource deadlock avoided" (EDEADLK), however often
    it tries: the watcher failed 68 polls in a row on 2026-12-25."""
    rig = Rig(tmp_path)
    la.install(rig.places(), PLANNER, run=rig.run)
    assert [rig.agent(label).get("MaterializeDatalessFiles") for label in la.LABELS] == [True, True]


def test_installing_again_moves_the_checkout_to_the_latest_integration_and_reloads_the_agents(tmp_path):
    rig = Rig(tmp_path, checkout_exists=True)
    la.install(rig.places(), PLANNER, run=rig.run)
    checkout = str(rig.repo / ".claude/worktrees/runner-service")
    assert ["git", "-C", checkout, "checkout", "-q", "--detach", "origin/integration"] in rig.ran
    assert not any(a[3:5] == ["worktree", "add"] for a in rig.ran)
    boot_out = rig.ran.index(["launchctl", "bootout", "gui/501/apps.work-runner"])
    assert boot_out < rig.ran.index(["launchctl", "bootstrap", "gui/501", str(rig.home / "Library/LaunchAgents/apps.work-runner.plist")])


def test_it_waits_for_the_old_job_to_stop_before_loading_it_again(tmp_path):
    """On 2026-12-25 macOS had not let go of the runner yet, refused to load it, and the runner stayed off."""
    rig = Rig(tmp_path, checkout_exists=True)
    rig.loaded, rig.stopping = {"apps.work-runner"}, 4
    said = rig.install()
    assert rig.loaded == set(la.LABELS) and len(rig.slept) == 4
    assert [line.split(",")[0] for line in said[-2:]] == [f"loaded {label}" for label in la.LABELS]


def test_a_refused_load_is_tried_again(tmp_path):
    rig = Rig(tmp_path)
    rig.refuse = 2
    rig.install()
    assert rig.loaded == set(la.LABELS)


def test_a_job_that_never_loads_is_named_as_off_and_the_other_still_loads(tmp_path):
    rig = Rig(tmp_path)
    rig.refuse = la.LOAD_TRIES
    said = rig.install()
    assert said[-2].startswith("failed to load apps.work-runner, so it is off: Bootstrap failed")
    assert said[-1].startswith("loaded apps.planner-watch")


def test_install_refuses_without_a_gemini_key_and_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    rig = Rig(tmp_path, key=None)
    said = la.install(rig.places(), PLANNER, run=rig.run)
    assert rig.ran == [] and not (rig.home / "Library/LaunchAgents").exists() and "no Gemini key" in said[-1]


def test_the_key_from_the_environment_comes_first(tmp_path, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "from-the-environment")
    rig = Rig(tmp_path)
    la.install(rig.places(), PLANNER, run=rig.run)
    assert rig.agent("apps.planner-watch")["EnvironmentVariables"]["GEMINI_API_KEY"] == "from-the-environment"


def test_uninstall_unloads_both_agents_and_deletes_their_files_and_keeps_the_checkout(tmp_path):
    rig = Rig(tmp_path, checkout_exists=True)
    la.install(rig.places(), PLANNER, run=rig.run)
    rig.ran.clear()
    la.uninstall(rig.places(), run=rig.run)
    assert rig.ran == [["launchctl", "bootout", f"gui/501/{label}"] for label in la.LABELS]
    assert not any((rig.home / "Library/LaunchAgents" / f"{label}.plist").exists() for label in la.LABELS)
    assert (rig.repo / ".claude/worktrees/runner-service").exists()
