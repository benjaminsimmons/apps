"""Where a walkthrough's screenshots go: a folder of their own in Google Drive, never inside the task (Ben's choice,
2027-01-01), and the walkthrough's Screenshots part that links to it, which src/planner/buildReview.ts reads."""

import pathlib, re, subprocess, time

import work_attachments

PLACE = "Claude/walkthroughs"
ITEM_ID = "com.google.drivefs.item-id#S"   # Drive for desktop keeps each synced file's Drive id here


def folder_for(task, round_, attempt, checkout, roots=None):
    """A new folder for this try: in the synced Drive, or in the checkout when this computer has none."""
    roots = work_attachments.drive_roots() if roots is None else roots
    title = re.sub(r"[^\w,'-]+", " ", task["title"]).strip()[:80]
    base = pathlib.Path(roots[0]) / PLACE if roots else pathlib.Path(checkout) / work_attachments.DIR / "walkthroughs"
    place = base / title / f"round {round_}, try {attempt}"
    place.mkdir(parents=True, exist_ok=True)
    return place


def link(folder, wait=60):
    """The folder's address in Google Drive once it is uploaded, or "" when it has none."""
    if "CloudStorage" not in str(folder):
        return ""
    for _ in range(max(1, wait // 5)):
        found = subprocess.run(["xattr", "-p", ITEM_ID, str(folder)], capture_output=True, text=True).stdout.strip()
        if re.fullmatch(r"[\w-]+", found) and not found.startswith("local"):
            return f"https://drive.google.com/drive/folders/{found}"
        time.sleep(5)
    return ""


def part(found, address, not_here, wrong):
    """The walkthrough's Screenshots part: how many lines were followed, each that did not match or could not be tried, and the folder."""
    tried = [f for f in found if f[2] != not_here]
    lines = [f"Gemini followed {len(tried)} of {len(found)} lines on the screens, with a screenshot of each."]
    lines += [f"Does not match the screens: {line} {saw}" for _, line, verdict, saw in found if verdict == wrong]
    lines += [f"Not tried: {line} {saw}" for _, line, verdict, saw in found if verdict == not_here]
    return "\n\n## Screenshots\n" + "\n".join(lines + ([address] if address else []))
