"""Installs and removes the LaunchAgents that run the Mac runner (spec/work_runner.py --every 5) and the Planner
watcher (spec/planner_watch.py --every 60) on their own: started at login, restarted if they stop with an error,
each logging to ~/Library/Logs/apps-runner/<name>.log. They run from a checkout of integration kept for them,
~/dev/apps/.claude/worktrees/runner-service, never ~/dev/apps, whose branch changes; work orders still get their own
checkouts beside it. The templates beside this file hold no personal path or key: install fills them in, with the
Gemini key in the agents' environment (GEMINI_API_KEY, else GEMINI_TEST_KEY in ~/dev/apps/.env.local), and writes
them to ~/Library/LaunchAgents readable only by you. Installing again moves the checkout to the latest integration
and reloads both, so run it after every release. install.py and uninstall.py are the commands.
"""

import os, pathlib, plistlib, subprocess, sys, time
from dataclasses import dataclass

HERE = pathlib.Path(__file__).resolve().parent
LABELS = ("apps.work-runner", "apps.planner-watch")
sys.path.insert(0, str(HERE.parent))
from save_gemini_key_to_drive import read_env_key  # noqa: E402  (the one reader of .env.local)


@dataclass
class Places:
    home: pathlib.Path = pathlib.Path.home()
    repo: pathlib.Path = pathlib.Path.home() / "dev/apps"
    python: str = sys.executable
    uid: int = os.getuid()

    @property
    def checkout(self):
        return self.repo / ".claude" / "worktrees" / "runner-service"

    @property
    def agents(self):
        return self.home / "Library" / "LaunchAgents"

    @property
    def logs(self):
        return self.home / "Library" / "Logs" / "apps-runner"


def run_command(argv, cwd=None):
    done = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
    return done.returncode, done.stdout + done.stderr


def filled(value, names):
    if isinstance(value, str):
        for name, text in names.items():
            value = value.replace(name, text)
        return value
    if isinstance(value, list):
        return [filled(v, names) for v in value]
    if isinstance(value, dict):
        return {k: filled(v, names) for k, v in value.items()}
    return value


def agent_plist(label, places, planner, key):
    names = {"__PYTHON__": places.python, "__CHECKOUT__": str(places.checkout), "__PLANNER__": str(planner),
             "__REPO__": str(places.repo), "__LOGS__": str(places.logs)}
    agent = filled(plistlib.loads((HERE / f"{label}.plist").read_bytes()), names)
    agent["EnvironmentVariables"]["GEMINI_API_KEY"] = key
    return plistlib.dumps(agent)


UNLOAD_WAIT = 60   # seconds: macOS gives a job 20 to stop before it ends it
LOAD_TRIES = 5


def reload(label, places, path, run, sleep):
    """Unloads the job, waits until macOS has let go of it, loads it again and checks it is there: '' or what failed.
    Loading straight after unloading is refused while the old one is still stopping."""
    job = f"gui/{places.uid}/{label}"
    loaded = lambda: run(["launchctl", "print", job])[0] == 0   # noqa: E731
    run(["launchctl", "bootout", job])   # not loaded yet is fine
    for _ in range(UNLOAD_WAIT):
        if not loaded():
            break
        sleep(1)
    out = ""
    for left in range(LOAD_TRIES, 0, -1):
        out = run(["launchctl", "bootstrap", f"gui/{places.uid}", str(path)])[1]
        if loaded():
            return ""
        if left > 1:
            sleep(2)
    return out.strip()[-300:] or "macOS does not list it as loaded"


def install(places, planner, run=run_command, sleep=time.sleep):
    """Makes or updates the checkout, writes both agents and loads them; the lines it says (never the key)."""
    key = os.environ.get("GEMINI_API_KEY") or read_env_key(places.repo / ".env.local")
    if not key:
        return ["no Gemini key: set GEMINI_API_KEY, or GEMINI_TEST_KEY in ~/dev/apps/.env.local; nothing installed"]
    said, checkout = [], str(places.checkout)
    steps = [["git", "-C", str(places.repo), "fetch", "-q", "origin", "integration"]]
    steps += ([["git", "-C", checkout, "checkout", "-q", "--detach", "origin/integration"]] if places.checkout.exists() else
              [["git", "-C", str(places.repo), "worktree", "add", "--detach", checkout, "origin/integration"]])
    for argv in [*steps, ["npm", "ci", "--no-audit", "--no-fund"]]:
        code, out = run(argv, cwd=checkout if argv[0] == "npm" else None)
        if code != 0:
            return [*said, f"failed: {' '.join(argv)}: {out.strip()[-500:]}"]
        said.append(f"ran {' '.join(argv[:5])}")
    places.agents.mkdir(parents=True, exist_ok=True)
    places.logs.mkdir(parents=True, exist_ok=True)
    for label in LABELS:
        path = places.agents / f"{label}.plist"
        path.write_bytes(agent_plist(label, places, planner, key))
        path.chmod(0o600)
        why = reload(label, places, path, run, sleep)
        said.append(f"failed to load {label}, so it is off: {why}" if why else
                    f"loaded {label}, logging to {places.logs / label.split('.', 1)[1]}.log")
    return said


def uninstall(places, run=run_command):
    """Unloads both agents and deletes their files; the checkout stays, for `git worktree remove` if wanted."""
    said = []
    for label in LABELS:
        run(["launchctl", "bootout", f"gui/{places.uid}/{label}"])
        (places.agents / f"{label}.plist").unlink(missing_ok=True)
        said.append(f"removed {label}")
    return said
