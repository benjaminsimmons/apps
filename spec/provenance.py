"""Proves every file under src/ is exactly what was last built: from its card, by the runner (the card's exact code) or
the local model, or from a brief, by the agent that built it (spec/work_brief.py).

Reads spec/runs.jsonl (written by spec/qwen_build.py and spec/work_brief.py) and fails if any file under src/ has no version that
passed, or differs from the latest one. Run: python3 spec/provenance.py
"""

import json, pathlib, sys
import os

from build_helpers import file_hash

ROOT = pathlib.Path(os.environ.get("APPS_CHECKOUT") or pathlib.Path(__file__).resolve().parent.parent).resolve()   # APPS_CHECKOUT: the work order's checkout the runner runs this against


MADE = {"card": "built from its card", "brief": "built from a brief", "merge": "two builds, merged"}


def latest_versions(lines):
    """Each file's last version that passed its checks: {file: (hash, its maker: "card", "model", "brief" or "merge")}."""
    entries = (json.loads(l) for l in lines if l.strip())
    latest = {}
    for e in entries:
        if e.get("hash") and e.get("passed"):
            # A kept file is the same version again, so it keeps its maker.
            by = latest[e["file"]][1] if e.get("kept") and e["file"] in latest else e.get("by", "model")
            latest[e["file"]] = (e["hash"], by)
    return latest


def report(files, latest, hash_of):
    """(the report's lines, how many files fail) for these files under src/. The files that fail come last, just
    before the count, so a check output cut to its end still names them."""
    good_lines, bad_lines = [], []
    for rel in files:
        version, by = latest.get(rel, (None, ""))
        if version is None:
            bad_lines.append(f"{'NOT BUILT BY THE QUEUE':25} {rel}")
        elif version != hash_of(rel):
            bad_lines.append(f"{'CHANGED AFTER ITS BUILD':25} {rel}")
        else:
            good_lines.append(f"{MADE.get(by, 'model-written'):25} {rel}")
    bad = len(bad_lines)
    return good_lines + bad_lines + [f"{len(files) - bad} of {len(files)} files under src/ match their last build."], bad


def main():
    latest = latest_versions((ROOT / "spec" / "runs.jsonl").read_text().splitlines())
    files = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "src").rglob("*") if p.is_file())
    lines, bad = report(files, latest, lambda rel: file_hash((ROOT / rel).read_bytes()))
    print("\n".join(lines))
    return 1 if bad or not files else 0


if __name__ == "__main__":
    sys.exit(main())
