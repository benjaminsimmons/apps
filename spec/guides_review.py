"""The guides review of a release ("Build queue: the release script runs the guides review and sends the email"): a fresh,
read-only Claude reads what the branch changes and the app's own guides, and lists every sentence that is now wrong or
missing. spec/release_branch.py runs it before the checks; alone: python3 spec/guides_review.py

The answer is kept beside the checkout's git files, for exactly the src/ and public/ it read: releasing again with
neither changed does not pay for a second review.
"""

import json, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import agents  # noqa: E402
from agents import contract  # noqa: E402

BASE = "origin/integration"
READ = ("src", "public")
KEPT = "guides-review.json"
NOTHING = "Nothing to fix."
DIFF_LIMIT = 300_000   # characters of the change it is given; the rest it reads from the files
ASK = """You are checking the apps' own guides before a release. Below is every change under src/ and public/.

Read the in-app documentation of each app it touches, and the shared pages when it touches shared code:
- src/<app>/*GuideView.tsx and *HowItWorksView.tsx, and any component they show
- src/planner/ForAiView.tsx, src/planner/SummaryView.tsx and public/claude/SKILL.md
- each app's *SettingsView.tsx and src/shared/SettingsView.tsx
- src/home/PrivacyPage.tsx and src/home/Launcher.tsx
- public/schemas/*.schema.json, when the saved data gained a field

List every sentence that this change makes wrong or out of date, and everything new a person would look for there and not
find. Check each against the code before you list it. Leave out style, and anything that was already wrong before.
Reply with exactly `{nothing}` when there is none. Otherwise reply with one bullet for each and no other text:
- `<file>:<line>`: "<the sentence, or what is missing>": what the code does.
Change no files.

The files changed: {names}

The change:
```diff
{diff}
```"""


def git(checkout, *args):
    return subprocess.run(["git", "-C", str(checkout), *args], capture_output=True, text=True).stdout


def state(checkout):
    """What the review read: the committed src/ and public/."""
    return " ".join(git(checkout, "rev-parse", f"HEAD:{folder}").strip() for folder in READ)


def prompt(checkout):
    change = ["diff", f"{BASE}...HEAD"]
    return ASK.format(nothing=NOTHING, names=", ".join(git(checkout, *change, "--name-only", "--", *READ).split()),
                      diff=git(checkout, *change, "--", *READ)[:DIFF_LIMIT])


def review(checkout, get_agent=agents.get):
    """(whether the guides are right, what to fix or why it could not run)"""
    kept = pathlib.Path(checkout, git(checkout, "rev-parse", "--git-dir").strip(), KEPT)
    now = state(checkout)
    if kept.is_file():
        last = json.loads(kept.read_text())
        if last["state"] == now:
            return last["found"] == NOTHING, last["found"]
    result = get_agent("claude").run(contract.Job(task="Guides review", role="review", prompt=prompt(checkout), folder=checkout))
    if not result.passed:
        return False, f"the review could not run: {result.output.strip()[:500]}"
    said = result.output.strip()
    found = NOTHING if said.strip("`*. ").lower() == NOTHING.strip(".").lower() else said
    kept.write_text(json.dumps({"state": now, "found": found}))
    return found == NOTHING, found


if __name__ == "__main__":
    clean, text = review(pathlib.Path(__file__).resolve().parent.parent)
    print(text)
    sys.exit(0 if clean else 1)
