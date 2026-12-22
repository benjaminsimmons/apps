"""The runner's files: Ben's Planner file and the copies beside it, the cards, the runner log, and the check that
Planner can take the runner's write at all. Ben's file is only read: the runner's progress goes to its own copy,
through scripts/planner_edit.ts.
"""

import json, pathlib, re, subprocess, tempfile

import work_merge, work_prompts

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLANNER_EDIT = ROOT / "scripts" / "planner_edit.ts"
COPY_NAME = "planner-claude.json"   # scripts/planner_edit.ts writes only a file ending this today
WRITE_ACTIONS = ("setWork",)        # the Planner actions the runner's progress is written with


class WritePathMissing(RuntimeError):
    """Planner cannot take the runner's write, so no agent may run."""


def default_copy(planner):
    return pathlib.Path(planner).parent / COPY_NAME


def default_copies(planner, own_copy=None):
    """The copies beside Ben's file: every planner-*.json but his own (and `own_copy`, when given)."""
    folder, skip = pathlib.Path(planner).parent, {pathlib.Path(planner), pathlib.Path(own_copy or planner)}
    return [p for p in sorted(folder.glob("planner-*.json")) if p not in skip]


def read_planner(planner, copies=None):
    """(the merged tasks, Ben's Agents settings), from Ben's file and the copies (by default, every one beside it)."""
    ben = json.loads(pathlib.Path(planner).read_text())
    paths = default_copies(planner) if copies is None else list(dict.fromkeys(map(pathlib.Path, copies)))
    return work_merge.merge(ben, [json.loads(p.read_text()) for p in paths if p.exists()])


def read_cards(task, folder):
    """{card name: text} for each of the task's cards found in spec/cards/."""
    found = {}
    for name in work_prompts.cards_of(task):
        path = pathlib.Path(folder) / "spec" / "cards" / work_prompts.card_file(name)
        if path.exists():
            found[name] = path.read_text()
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
    """Writes the calls into the runner's copy with scripts/planner_edit.ts: prepare a draft, then write it."""
    with tempfile.TemporaryDirectory() as folder:
        calls_path, draft = pathlib.Path(folder) / "calls.json", pathlib.Path(folder) / "draft.json"
        calls_path.write_text(json.dumps(calls))
        node = ["node", "--experimental-strip-types", str(PLANNER_EDIT)]
        for argv in (node + ["prepare", str(planner), str(own_copy), str(calls_path), str(draft)],
                     node + ["write", str(draft), str(own_copy)]):
            code, output = run(argv)
            if code != 0:
                raise RuntimeError(f"planner_edit.ts {argv[3]} failed: {output.strip()}")
