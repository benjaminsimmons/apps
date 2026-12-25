"""A checkout per work order: each task builds in its own git worktree, on its own branch named for the task, made
once from integration beside the runner's checkout (.claude/worktrees/<branch>), so tasks never build over each
other and the runner's own checkout never moves. Each step that changes files is committed there, naming its task.
Nothing is pushed or merged: a release takes the branch.
"""

import pathlib, re, subprocess

BASE = "origin/integration"
SETUP = ["npm", "ci", "--no-audit", "--no-fund"]
NAME_LIMIT = 60


def git(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, text=True)


def files_state(folder):
    """The checkout's commit and every change since, new files included, to tell whether a step changed anything; None
    when the folder is not a checkout of its own."""
    top = git(folder, "rev-parse", "--show-toplevel")
    if top.returncode != 0 or pathlib.Path(top.stdout.strip()).resolve() != pathlib.Path(folder).resolve():
        return None
    new = git(folder, "ls-files", "--others", "--exclude-standard").stdout.split("\n")
    texts = [(n, (pathlib.Path(folder) / n).read_bytes()) for n in new if n and (pathlib.Path(folder) / n).is_file()]
    return git(folder, "rev-parse", "HEAD").stdout, git(folder, "diff", "HEAD").stdout, texts


def branch_for(task):
    """work-<the task's title in lower case, words joined by dashes>, at most NAME_LIMIT characters."""
    words = re.sub(r"[^a-z0-9]+", "-", task["title"].lower()).strip("-")
    return ("work-" + words)[:NAME_LIMIT].rstrip("-")


def npm_ci(path):
    done = subprocess.run(SETUP, cwd=path, capture_output=True, text=True)
    if done.returncode != 0:
        raise RuntimeError(f"npm ci failed in {path}: {(done.stdout + done.stderr)[-500:]}")


def checkout_for(task, repo, base=BASE, setup=npm_ci):
    """The work order's own checkout, made (and set up with `setup`) the first time it is needed, and otherwise left
    as it is: the runner runs its own current scripts against it, so none are copied in."""
    branch = branch_for(task)
    path = pathlib.Path(repo) / ".claude" / "worktrees" / branch
    if path.exists():
        return path
    if base.startswith("origin/"):
        git(repo, "fetch", "-q", "origin", base.split("/", 1)[1])   # a read: integration as it is now
    exists = git(repo, "rev-parse", "--verify", "--quiet", f"refs/heads/{branch}").returncode == 0
    made = git(repo, "worktree", "add", "-q", str(path), branch) if exists else \
        git(repo, "worktree", "add", "-q", "-b", branch, str(path), base)
    if made.returncode != 0:
        raise RuntimeError(f"could not make the checkout for {task['title']!r}: {made.stderr.strip()}")
    setup(path)
    return path


NEVER_COMMIT = (":(exclude,glob)**/__pycache__/**", ":(exclude,glob)**/*.pyc", ":(exclude).work-attachments")   # the task's attached files (work_attachments)


def commit(path, title, what, titles=None):
    """Commits every change in the checkout as one step of the task (or of `titles`, each named on its own line); the
    commit's hash, or None with nothing to commit. Python cache files are never committed, .gitignore or not."""
    git(path, "add", "-A", "--", ".", *NEVER_COMMIT)
    return commit_staged(path, title, what, titles)


def commit_staged(path, title, what, titles=None):
    """Commits what is staged, as commit() says."""
    if git(path, "diff", "--cached", "--quiet").returncode == 0:
        return None
    tasks = "\n".join(f"Planner task: {t}" for t in titles or [title])
    done = git(path, "commit", "-q", "-m", f"{title}: {what}\n\n{tasks}")
    if done.returncode != 0:
        raise RuntimeError(f"could not commit {what!r} for {title!r}: {(done.stdout + done.stderr).strip()[-500:]}")
    return git(path, "rev-parse", "--short", "HEAD").stdout.strip()


def reset(path):
    """Drops every change since the last commit, new files included (ignored ones, such as node_modules, stay), so a
    step that failed leaves nothing for the next try to start on."""
    for args in (["reset", "-q", "--hard", "HEAD"], ["clean", "-q", "-fd"]):
        done = git(path, *args)
        if done.returncode != 0:
            raise RuntimeError(f"could not reset {path}: {done.stderr.strip()[-500:]}")


def keep_built(path, title, line):
    """After a failed build of several cards, commits the cards that built (each card, its file and its tests), so the
    reset that follows drops only the rest; the commit's hash, or None when no card built."""
    from build_helpers import card_fields
    built = [n[len("build "):] for n, ok in (line.get("checks") or {}).items() if ok and n.startswith("build ") and n.endswith(".md")]
    paths = []
    for name in built:
        card = pathlib.Path(path) / "spec" / "cards" / name
        if card.exists():
            file, tests, _ = card_fields(card.read_text())
            paths += [p for p in [f"spec/cards/{name}", file, *tests] if p and (pathlib.Path(path) / p).exists()]
    if not paths:
        return None
    git(path, "add", "--", *paths)
    return commit_staged(path, title, f"kept the cards that built: {', '.join(built)}")
