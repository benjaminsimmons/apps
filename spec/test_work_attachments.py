"""The files attached to a task reach the agent that writes its cards ("Build queue: the runner gives Claude every file
attached to a task when it writes the cards"): images on the task, the files in its attachment folder, and its steps."""

import base64, subprocess

import work_attachments, work_branch, work_prompts

JPEG = base64.b64encode(b"\xff\xd8\xff\xe0 a picture").decode()
TASK_ID = "32fd7bbc-2577-41dc-983b-a5c27ceebd45"
FOLDER = "https://drive.google.com/drive/folders/160VFFHA-aW-E_wqqXNMVyNK2Mpcs6Ae4"


def task(**more):
    return {"id": TASK_ID, "title": "Sprint planning mode for iphone", "notes": "The design.", "steps": [], **more}


def drive_with_folder(tmp_path, files):
    root = tmp_path / "My Drive"
    folder = root / "test-Planner attachments" / f"Sprint planning mode for iphone [{TASK_ID}]"
    folder.mkdir(parents=True)
    for name, text in files.items():
        (folder / name).write_text(text)
    return root


def test_images_on_the_task_and_files_in_its_folder_are_saved_in_the_checkout_and_named_in_the_prompt(tmp_path):
    checkout = tmp_path / "work"
    checkout.mkdir()
    drive = drive_with_folder(tmp_path, {"design.pdf": "a document", "notes.txt": "more"})
    t = task(attachments=[{"id": "a", "kind": "image", "data": "data:image/jpeg;base64," + JPEG, "caption": "Wireframe 1", "at": "x"},
                          {"id": "b", "kind": "image", "data": "data:image/png;base64," + JPEG, "caption": "", "at": "y"}],
             custom={"field": FOLDER})
    found = work_attachments.gather(t, checkout, drive_roots=[drive])
    names = [f.path for f in found.files]
    assert names == [".work-attachments/image-1.jpg", ".work-attachments/image-2.png",
                     ".work-attachments/design.pdf", ".work-attachments/notes.txt"]
    assert (checkout / ".work-attachments/design.pdf").read_text() == "a document"
    assert (checkout / ".work-attachments/image-1.jpg").read_bytes() == base64.b64decode(JPEG)
    prompt = work_prompts.prompt_for("cards", t, 1, folder=checkout, drive_roots=[drive])
    assert "Attached files: read each before you write the cards" in prompt
    assert "- .work-attachments/image-1.jpg (Wireframe 1)" in prompt and "- .work-attachments/notes.txt" in prompt


def test_a_task_with_no_attachments_or_steps_gets_the_prompt_it_got_before(tmp_path):
    t = task()
    assert work_prompts.about(t) == "Task: Sprint planning mode for iphone\nNotes: The design.\nSpec cards: none yet\n"
    assert work_attachments.gather(t, tmp_path, drive_roots=[tmp_path]).files == []
    assert "Attached files" not in work_prompts.prompt_for("cards", t, 1, folder=tmp_path, drive_roots=[tmp_path])


def test_the_tasks_steps_are_in_the_prompt(tmp_path):
    t = task(steps=[{"id": "1", "title": "Draw the three filters", "done": True}, {"id": "2", "title": "Write the test", "done": False}])
    head = work_prompts.about(t)
    assert "Steps:\n- Draw the three filters (done)\n- Write the test\n" in head


def test_an_attachment_folder_the_runner_cannot_reach_is_named_and_does_not_stop_the_step(tmp_path):
    t = task(custom={"field": FOLDER})
    found = work_attachments.gather(t, tmp_path, drive_roots=[tmp_path / "no drive here"])
    assert found.files == [] and found.unread == [FOLDER]
    prompt = work_prompts.prompt_for("cards", t, 1, folder=tmp_path, drive_roots=[tmp_path / "no drive here"])
    assert f"could not be read on this machine: {FOLDER}" in prompt


def test_attached_files_are_never_committed_on_the_work_branch(tmp_path):
    repo = tmp_path / "apps"
    repo.mkdir()
    for args in (["init", "-q", "-b", "integration"], ["config", "user.name", "T"], ["config", "user.email", "t@example.invalid"]):
        subprocess.run(["git", "-C", str(repo), *args], check=True)
    (repo / "README.md").write_text("apps\n")
    work_branch.commit(repo, "a task", "start")
    work_attachments.gather(task(attachments=[{"id": "a", "kind": "image", "data": "data:image/jpeg;base64," + JPEG,
                                               "caption": "", "at": "x"}]), repo, drive_roots=[])
    (repo / "card.md").write_text("a card\n")
    work_branch.commit(repo, "a task", "the cards")
    shown = subprocess.run(["git", "-C", str(repo), "show", "--name-only", "--format=", "HEAD"], capture_output=True, text=True).stdout
    assert shown.split() == ["card.md"]
