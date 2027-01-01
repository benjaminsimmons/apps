"""Qwen building from a brief with Qwen Code, a coding agent that lets the local model search the code, edit files and
run the checks itself. Up to TRIES sessions of SESSION seconds each, every later one told what still fails; then the
build is handed on. The settings are those that passed the trials of 2026-12-25 and 26.

It runs inside macOS's own sandbox: it writes only in the work order's checkout, never to the tests it was given, reads
nothing else in the home folder, and reaches only the model on this Mac, so it cannot push, release or write Planner.

Set up once per Mac, into HOME_FOLDER below (never inside the repository):
    npm install --ignore-scripts --prefix "$HOME/Library/Application Support/apps-runner/qwen-code/agent" @qwen-code/qwen-code@0.31.1
    ollama pull qwen3.6:27b-coding && ollama create qwen36-27b-96k -f spec/qwen-code.Modelfile
"""

import concurrent.futures, fcntl, json, pathlib, re, shutil, subprocess, time, urllib.request

import browser_port, ollama_server, qwen_model, work_brief
from agents import contract

SPEC = pathlib.Path(__file__).resolve().parent
HOME_FOLDER = pathlib.Path.home() / "Library/Application Support/apps-runner/qwen-code"
MODEL, WINDOW, REPLY = "qwen36-27b-96k", 98304, 16000   # Qwen Code keeps part of the window free, so a larger reply shrinks what it remembers
TRIES, SESSION = 3, 50 * 60
TIME_UP = "wall-clock budget"   # in what Qwen Code says when --max-wall-time stops it
SILENCE = 30 * 60 * 1000   # milliseconds: Ollama sends nothing during a long edit, and Qwen Code gave up after four minutes
QUICK_CHECKS = (("TESTS", ["npx", "vitest", "run"]), ("TYPES", ["npx", "tsc", "-b"]), ("LINT", ["npx", "eslint", "--quiet", "."]))
LAST_CHECKS = (("BUILD", ["npm", "run", "build"]), ("BROWSER TESTS", ["npm", "run", "e2e"]))
FAILURE_CHARS = 6000
CUT_OFF = "TIME LIMIT:\nthe last session was stopped by the time limit before it said it had finished, so the work may be half done"


def cli():
    return HOME_FOLDER / "agent/node_modules/@qwen-code/qwen-code/cli.js"


def settings():
    base = ollama_server.URL + "/v1"
    return {
        "modelProviders": {"openai": [{"id": MODEL, "name": MODEL, "baseUrl": base, "envKey": "OLLAMA_API_KEY", "generationConfig": {
            "contextWindowSize": WINDOW, "timeout": SILENCE, "samplingParams": {"temperature": 0.6, "top_p": 0.95, "max_tokens": REPLY}}}]},
        "env": {"OLLAMA_API_KEY": "ollama"}, "security": {"auth": {"selectedType": "openai"}},
        "model": {"name": MODEL, "catalogRefresh": False, "baseUrl": base},
        "privacy": {"usageStatisticsEnabled": False}, "telemetry": {"enabled": False}, "general": {"enableAutoUpdate": False}, "$version": 4,
        "memory": {"enableManagedAutoMemory": False, "enableManagedAutoDream": False, "enableAutoSkill": False},
        "hooks": {"PostToolUse": [{"matcher": "^(edit|write_file)$", "hooks": [
            {"type": "command", "name": "check", "command": f"node '{SPEC / 'qwen_code_check.cjs'}'", "timeout": 120000}]}]},
        "tools": {"eager": ["read_file", "write_file", "edit", "glob", "grep_search", "run_shell_command"]},
        "permissions": {"deny": ["agent", "skill", "web_fetch", "ask_user_question", "todo_write"]},
        "context": {"clearContextOnIdle": {"toolResultsThresholdMinutes": -1, "toolResultsTotalCharsThreshold": -1}},
    }


def limits(folder, place, given, git_folder):
    """The sandbox's rules. Later rules win, so the files it may not change come last."""
    home = pathlib.Path.home()
    subpaths = lambda paths: " ".join(f'(subpath "{p}")' for p in paths)
    locked = " ".join(f'(literal "{folder / f}")' for f in [*given, "QWEN.md", ".qwenignore", ".git"])
    parents = " ".join(f'(literal "{p / "package.json"}")' for p in folder.parents if home in p.parents)   # vite looks for one above the checkout
    return f"""(version 1)
(allow default)
(deny network*)
(allow network* (remote ip "localhost:11434"))
(allow network* (local unix) (remote unix))
(deny file-write*)
(allow file-write* {subpaths([folder, place])} (literal "/dev/null") (literal "/dev/tty") (literal "/dev/dtracehelper") (regex #"^/dev/fd/"))
(deny file-write* {locked})
(deny file-read* (subpath "{home}"))
(allow file-read-metadata (subpath "{home}"))
(allow file-read* {subpaths([folder, place, HOME_FOLDER / "agent", git_folder])} (literal "{SPEC / 'qwen_code_check.cjs'}") {parents})
(deny file-write* (subpath "{git_folder}"))
(deny process-exec (literal "/bin/launchctl") (literal "/usr/bin/open") (literal "/usr/bin/osascript"))
"""


class Session:
    """One build's own home, limits and logs, outside the checkout."""

    def __init__(self, folder, given):
        self.folder = pathlib.Path(folder).resolve()
        self.place = HOME_FOLDER / "builds" / self.folder.name
        shutil.rmtree(self.place, ignore_errors=True)
        for name in ("home/.qwen", "tmp"):
            (self.place / name).mkdir(parents=True)
        (self.place / "home/.qwen/settings.json").write_text(json.dumps(settings(), indent=1))
        common = work_brief.git(self.folder, "rev-parse", "--path-format=absolute", "--git-common-dir").strip()
        (self.place / "limits.sb").write_text(limits(self.folder, self.place, given, pathlib.Path(common).resolve()))

    def argv(self, args):
        env = {"HOME": self.place / "home", "TMPDIR": self.place / "tmp", "PATH": "/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
               "LANG": "en_AU.UTF-8", "TERM": "dumb", "CI": 1, "OLLAMA_API_KEY": "ollama", "QWEN_STREAM_IDLE_TIMEOUT_MS": SILENCE,
               "npm_config_offline": "true", "GIT_OPTIONAL_LOCKS": 0}
        return ["env", "-i", *(f"{k}={v}" for k, v in env.items()), "sandbox-exec", "-f", str(self.place / "limits.sb"), *args]

    def run(self, args, limit=900):
        """(exit code, output) of one check inside the limits."""
        try:
            done = subprocess.run(self.argv(args), cwd=self.folder, capture_output=True, text=True, timeout=limit)
            return done.returncode, plain(done.stdout + done.stderr)
        except subprocess.TimeoutExpired:
            return 1, f"stopped after {limit // 60} minutes"

    def ask(self, prompt, n):
        """One Qwen Code session: (tokens, replies, last words, whether the time limit cut it off). One model run at a time on this Mac: every checkout
        shares the lock. It stays in the runner's process group, so stopping the runner stops it too."""
        log = self.place / f"try-{n}.jsonl"
        with open(qwen_model.model_lock_path(), "w") as lock, open(log, "w") as out, open(self.place / f"try-{n}.err", "w") as err:
            fcntl.flock(lock, fcntl.LOCK_EX)
            cut = False
            try:
                subprocess.run(self.argv(["node", str(cli()), "--approval-mode", "yolo", "--max-wall-time", f"{SESSION}s",
                                          "--output-format", "stream-json", "-m", MODEL, "-p", prompt]),
                               cwd=self.folder, stdin=subprocess.DEVNULL, stdout=out, stderr=err, timeout=SESSION + 120)
            except subprocess.TimeoutExpired:
                cut = True   # what it wrote is still checked
        return *used(log.read_text()), cut or TIME_UP in (self.place / f"try-{n}.err").read_text()


def plain(text):
    return re.sub(r"\x1b\[[0-9;]*m", "", text)


def used(log):
    """(tokens, replies, last words) of a session's event log."""
    tokens, replies, said = 0, 0, ""
    for line in log.splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if event.get("type") != "assistant":
            continue
        message = event.get("message") or {}
        usage = message.get("usage") or {}
        tokens += usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
        replies += 1
        said = next((p["text"] for p in reversed(message.get("content") or []) if p.get("type") == "text"), said)
    return tokens, replies, said


def free_model():
    """Unloads the model, about 20 GB, before the browser tests; it loads again by itself."""
    try:
        body = json.dumps({"model": MODEL, "keep_alive": 0}).encode()
        urllib.request.urlopen(urllib.request.Request(ollama_server.URL + "/api/generate", body, {"Content-Type": "application/json"}), timeout=60).read()
    except OSError:
        pass   # only memory is at stake


def run_plain(argv, folder, limit=1800):
    try:
        done = subprocess.run(argv, cwd=folder, capture_output=True, text=True, timeout=limit)
        return done.returncode, plain(done.stdout + done.stderr)
    except subprocess.TimeoutExpired:
        return 1, f"stopped after {limit // 60} minutes"


def still_fails(session, body):
    """What fails now, as text for the next try; '' when everything passes. The site's build and the browser tests come
    last, outside the limits as the runner's own checks run them, and only when the quick checks pass."""
    _, ok, why = work_brief.files_check(session.folder, body)
    with concurrent.futures.ThreadPoolExecutor() as pool:
        ran = list(pool.map(lambda c: (c[0], *session.run(c[1])), QUICK_CHECKS))
    failed = ([] if ok else [f"FILES:\n{why}"]) + [f"{name}:\n{out[-FAILURE_CHARS:]}" for name, code, out in ran if code != 0]
    if failed:
        return "\n\n".join(failed)
    free_model()
    for name, argv in LAST_CHECKS:
        if name == "BROWSER TESTS" and not browser_port.wait_for_port()[0]:
            break   # another suite holds the port: the runner's own check waits for it again
        code, out = run_plain(argv, session.folder)
        if code != 0:
            return f"{name}:\n{out[-FAILURE_CHARS:]}"
    return ""


def build(job, start, agent="qwen"):
    """The Result of building the job's brief. Out of tries, it is handed off, so the next agent takes it at once."""
    if not cli().is_file():
        return contract.failed(agent, job, f"Qwen Code is not set up on this Mac: see the top of spec/{pathlib.Path(__file__).name}")
    session = Session(job.folder, work_brief.given_tests(job.brief))
    tokens, failing, said, n = 0, "", "", 0
    for n in range(1, TRIES + 1):
        again = (f"\n\n## What fails now\nAn earlier try left the code as it is. Read it, then fix this:\n\n{failing}") if failing else ""
        if not ollama_server.ensure():   # it can also stop between tries
            return contract.failed(agent, job, f"Ollama, which runs Qwen, did not start: see {ollama_server.LOG}", contract.minutes_since(start))
        spent, replies, said, cut = session.ask(job.prompt + again, n)
        tokens += spent
        if replies == 0:   # the model or Qwen Code did not start: not a try at the work
            why = (session.place / f"try-{n}.err").read_text()[-800:]
            return contract.failed(agent, job, f"Qwen Code gave no reply: {why}", contract.minutes_since(start))
        failing = still_fails(session, job.brief)
        if cut:   # the old tests can pass on half the work, so a session cut off never finishes the build
            failing = "\n\n".join([CUT_OFF, failing or "Every check passes on what is there. Go through each line under Done when, "
                                   "finish what is missing with its tests, and say when it is all done."])
        if not failing:
            break
    minutes = contract.minutes_since(start)
    tries = f"{n} {'try' if n == 1 else 'tries'}"
    checks = [contract.check("Qwen Code built the brief", not failing, f"{tries}, still failing:\n{failing}"[:4000] if failing else tries)]
    result = contract.result(agent, job, said or "built", checks, minutes, {"qwenMinutes": minutes, "qwenTokens": tokens}, tokens)
    if failing:
        result.log["result"] = "handed off"
    return result
