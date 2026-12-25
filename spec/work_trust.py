"""The trust checks that decide whether a build or fix is trusted: the project's own package.json scripts, so the
runner checks exactly what a person running them would. Pure: the list, and the latest result of each on a task.
"""

import pathlib, sys

import work_decisions

SPEC = pathlib.Path(__file__).resolve().parent

TRUST_CHECKS = [("tests", ["npm", "run", "test"]), ("typecheck", ["npm", "run", "typecheck"]),
                ("lint", ["npm", "run", "lint"]), ("build", ["npm", "run", "build"]),
                ("browser tests", ["npm", "run", "e2e"]),
                ("provenance", ["env", "APPS_CHECKOUT=.", sys.executable, str(SPEC / "provenance.py")])]   # every file under src/ is its card's
# last build; the runner's own current check, run against the checkout ("Build queue: the runner stops copying its own scripts")
TRUST_NAMES = tuple(name for name, _ in TRUST_CHECKS)
OUTPUT_LIMIT = 1500            # characters kept from the end of each check's output in a prompt


def trimmed(text, limit=OUTPUT_LIMIT):
    text = text or ""
    return text if len(text) <= limit else "…" + text[-limit:]


def latest_results(task):
    """[(name, passed, trimmed output)] of the latest run of each trust check: the last build or fix's."""
    latest = {}
    for c in work_decisions.work_of(task).get("checks", []):
        if c["name"] in TRUST_NAMES:
            latest[c["name"]] = c
    return [(n, latest[n]["passed"], trimmed(latest[n].get("output"))) for n in TRUST_NAMES if n in latest]
