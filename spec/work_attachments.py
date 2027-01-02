"""The files attached to a task, saved in its work order's checkout for the agent to read ("Build queue: the runner gives
Claude every file attached to a task when it writes the cards"; it writes a brief now). Planner keeps them two ways: images on the task itself
(PNG or JPEG data URLs), and the task's attachment folder, `<prefix>Planner attachments/<title> [<task id>]/` in Google
Drive, which Drive for desktop syncs to this Mac. The folder is found by the task id in its name, as Planner finds it.
The copies go in DIR, which is never committed (work_branch.NEVER_COMMIT)."""

import base64, dataclasses, pathlib, re, shutil

DIR = ".work-attachments"
ROOT_NAMES = ("test-Planner attachments", "Planner attachments")
FOLDER_LINK = re.compile(r"^https://drive\.google\.com/drive/folders/[\w-]+$")
DATA_URL = re.compile(r"^data:image/(png|jpeg);base64,(.+)$", re.S)


@dataclasses.dataclass
class Attached:
    path: str       # relative to the checkout
    label: str      # the image's caption, or "" for a file from the folder


@dataclasses.dataclass
class Found:
    files: list
    unread: list    # attachment folder links or paths that could not be read here


def drive_roots():
    """Every synced 'My Drive' on this Mac."""
    return sorted(pathlib.Path.home().glob("Library/CloudStorage/GoogleDrive-*/My Drive"))


def task_folder(task_id, roots):
    for root in roots:
        for name in ROOT_NAMES:
            parent = pathlib.Path(root) / name
            if parent.is_dir():
                for folder in sorted(parent.iterdir()):
                    if folder.is_dir() and folder.name.endswith(f"[{task_id}]"):
                        return folder
    return None


def folder_refs(task):
    """The attachment folder values on the task: Drive folder links, or paths in folder mode."""
    values = [v for v in (task.get("custom") or {}).values() if isinstance(v, str)]
    return [v for v in values if FOLDER_LINK.match(v) or v.startswith("/")]


def gather(task, checkout, drive_roots=None):
    """Saves the task's images and its attachment folder's files in `checkout`/DIR, each once; what was saved, and the
    folders that could not be read."""
    roots = drive_roots if drive_roots is not None else globals()["drive_roots"]()
    out = pathlib.Path(checkout) / DIR
    files, unread = [], []

    def save(name, write, label):
        out.mkdir(exist_ok=True)
        write(out / name)
        files.append(Attached(f"{DIR}/{name}", label))

    images = [a for a in task.get("attachments") or [] if a.get("kind") == "image"]
    for i, image in enumerate(images, 1):
        found = DATA_URL.match(image.get("data") or "")
        if found:
            data = base64.b64decode(found.group(2))
            save(f"image-{i}.{'jpg' if found.group(1) == 'jpeg' else 'png'}", lambda p, d=data: p.write_bytes(d), image.get("caption") or "")
    refs = folder_refs(task)
    folder = task_folder(task.get("id", ""), roots) if refs or task.get("id") else None
    if folder is None:
        local = [pathlib.Path(r) for r in refs if r.startswith("/") and pathlib.Path(r).is_dir()]
        folder = local[0] if local else None
    if folder is not None:
        for f in sorted(p for p in folder.iterdir() if p.is_file() and not p.name.startswith(".")):
            save(f.name, lambda p, src=f: shutil.copyfile(src, p), "")
    elif refs:
        unread = refs
    return Found(files, unread)


def prompt_lines(found):
    """The lines for the prompt: the files to read, and the folders that could not be."""
    lines = []
    if found.files:
        lines.append("Attached files: read each before you write the brief (screenshots, wireframes and documents Ben attached):")
        lines += [f"- {f.path}" + (f" ({f.label})" if f.label else "") for f in found.files]
    for ref in found.unread:
        lines.append(f"The task's attachment folder could not be read on this machine: {ref}")
    return "".join(line + "\n" for line in lines)
