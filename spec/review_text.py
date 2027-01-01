"""The parts of a build review the build queue reads back, by heading, as src/planner/buildReview.ts reads them. Pure.
"Build queue: after a build is sent back, the new review and steps to try cover what was changed"."""

import re

ASKED, CHANGED = "What you asked for", "What changed"   # a later round's review opens with these two; Planner reads the first
ANSWERED = re.compile(r"^(done|not done):\s*\S", re.I)
HEADING = re.compile(r"^#{1,6}\s+(.*?):?\s*$")
MARKER = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+")


def under(body, name):
    """The lines under the heading with this name, without list marks or blank lines; [] when it is not there."""
    found, inside = [], False
    for line in (body or "").splitlines():
        heading = HEADING.match(line.strip())
        if heading:
            inside = heading[1].lower() == name.lower()
        elif inside and line.strip():
            found.append(MARKER.sub("", line).strip())
    return found


def missing(body):
    """What a later round's review leaves out: [] when it says whether each point was done and what changed."""
    asked = [line.replace("*", "") for line in under(body, ASKED)]
    return [name for name, ok in ((ASKED, asked and all(ANSWERED.match(line) for line in asked)), (CHANGED, under(body, CHANGED))) if not ok]
