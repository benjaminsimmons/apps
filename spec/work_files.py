"""The runner's files: Ben's Planner file and the copies beside it, the cards, the runner log, and the check that
Planner can take the runner's write at all. Ben's file is only read: the runner's progress goes to its own copy,
through scripts/planner_edit.ts.
"""

import errno, json, pathlib, re, subprocess, tempfile, time

import work_merge, work_prompts

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLANNER_EDIT = ROOT / "scripts" / "planner_edit.ts"
# The previous copy is saved here before each write, ten kept per agent; beside the runner's log, so a restart keeps them.
COPY_BACKUPS = pathlib.Path.home() / "Library" / "Application Support" / "apps-runner" / "copy-backups"
COPY_NAME = "planner-claude.json"   # the runner's own copy, unless --copy names another
COPY_AGENTS = ("claude", "qwen", "gemini")   # the agents with a copy, as COPY_AGENTS in src/planner/agentCopies.ts
WRITE_ACTIONS = ("setWork",)        # the Planner actions the runner's progress is written with


class WritePathMissing(RuntimeError):
    """Planner cannot take the runner's write, so no agent may run."""


def is_copy(name):
    """True for an agent's copy: a name ending planner-<agent>.json, as in Drive, where a prefix comes first
    (test-planner-qwen.json, test-<address>-planner-claude.json). Another app's file never is."""
    return any(name.endswith(f"planner-{agent}.json") for agent in COPY_AGENTS)


def default_copy(planner):
    """The runner's own copy: the file beside Ben's whose name ends planner-claude.json, else planner-claude.json."""
    folder = pathlib.Path(planner).parent
    found = sorted(p for p in folder.glob(f"*{COPY_NAME}") if p.is_file())
    return found[0] if found else folder / COPY_NAME


def default_copies(planner, own_copy=None):
    """The agents' copies beside Ben's file, by their Drive names too, but his own file and `own_copy`."""
    folder, skip = pathlib.Path(planner).parent, {pathlib.Path(planner), pathlib.Path(own_copy or planner)}
    return [p for p in sorted(folder.iterdir()) if p.is_file() and is_copy(p.name) and p not in skip]


READ_TRIES, READ_WAIT = 3, 2      # tries at a file Google Drive is still saving, and seconds between them
WRITE_TRIES, WRITE_WAIT = 20, 15  # longer before a write: a step that took an hour is lost if it cannot be saved


class UnreadableFile(OSError):
    """One of Planner's files stayed unreadable; the message names it."""


def read_json(path, tries=READ_TRIES, wait=READ_WAIT):
    """The file's JSON, read again after a wait while the Mac's copy is not whole: Drive answers "Resource deadlock
    avoided" (EDEADLK) while it saves, and a half-synced copy is cut short, so it is not JSON."""
    path = pathlib.Path(path)
    for left in range(tries, 0, -1):
        try:
            return json.loads(path.read_text())
        except OSError as e:
            if e.errno != errno.EDEADLK:
                raise
            why = "Google Drive is still saving it"
        except ValueError:   # not JSON, or cut in the middle of a letter
            why = f"the Mac's copy is cut short or damaged ({path.stat().st_size:,} bytes)"
        if left > 1:
            time.sleep(wait)
    raise UnreadableFile(f"could not read {path.name}: {why}")


def read_planner(planner, copies=None):
    """(the merged tasks, Ben's Agents settings), from Ben's file and the copies (by default, every one beside it)."""
    ben = read_json(planner)
    paths = default_copies(planner) if copies is None else list(dict.fromkeys(map(pathlib.Path, copies)))
    return work_merge.merge(ben, [read_json(p) for p in paths if p.exists()])


def read_cards(task, folder):
    """{card name: text} for every card the work order builds, found in spec/cards/: the task's named cards and
    every card its cards document added, so the tester checks the whole build."""
    found = {}
    for path in work_prompts.card_paths(task, folder):
        if path.exists():
            found[path.stem] = path.read_text()
    return found


def append_log(path, line):
    """One JSON line onto the log, its folder made when first written."""
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "a") as log:
        log.write(json.dumps(line) + "\n")


def missing_actions(folder, names=WRITE_ACTIONS):
    """The names that no Planner actions source (src/planner/actions.ts, src/planner/*Actions.ts) defines."""
    sources = sorted((pathlib.Path(folder) / "src" / "planner").glob("*ctions.ts"))
    text = "\n".join(p.read_text() for p in sources if p.name == "actions.ts" or p.name.endswith("Actions.ts"))
    return [n for n in names if not re.search(rf"^\s*{re.escape(n)}\s*\(", text, re.MULTILINE)]


def preflight(folder):
    """Refuses, naming what is missing, when scripts/planner_edit.ts would refuse the runner's write."""
    missing = missing_actions(folder)
    if missing:
        raise WritePathMissing(
            f"the runner cannot write its progress: Planner has no action {', '.join(repr(m) for m in missing)} in "
            f"src/planner/, so scripts/planner_edit.ts would refuse every call. No agent was run. "
            f"Add the action to Planner first.")


def run_node(argv):
    done = subprocess.run(argv, cwd=ROOT, capture_output=True, text=True)
    return done.returncode, done.stdout + done.stderr


def planner_edit(calls, planner, own_copy, run=run_node):
    """Writes the calls into the runner's copy with scripts/planner_edit.ts: prepare a draft, then write it. Waits for
    both files to be whole first."""
    for path in (planner, own_copy):
        if pathlib.Path(path).exists():
            read_json(path, WRITE_TRIES, WRITE_WAIT)
    with tempfile.TemporaryDirectory() as folder:
        calls_path, draft = pathlib.Path(folder) / "calls.json", pathlib.Path(folder) / "draft.json"
        calls_path.write_text(json.dumps(calls))
        node = ["node", "--experimental-strip-types", str(PLANNER_EDIT)]
        for argv in (node + ["prepare", str(planner), str(own_copy), str(calls_path), str(draft)],
                     node + ["write", str(draft), str(own_copy), "--backup-dir", str(COPY_BACKUPS)]):
            code, output = run(argv)
            if code != 0:
                raise RuntimeError(f"planner_edit.ts {argv[3]} failed: {output.strip()}")
