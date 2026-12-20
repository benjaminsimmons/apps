"""Proves every file under src/ is exactly what was last built from its card, by the runner (the card's exact
code) or by the local model.

Reads spec/runs.jsonl (written by spec/qwen_build.py) and fails if any file under src/ has no version that
passed, or differs from the latest one. Run: python3 spec/provenance.py
"""

import json, pathlib, sys

from build_helpers import file_hash

ROOT = pathlib.Path(__file__).resolve().parent.parent


def latest_versions(lines):
    """Each file's last version that passed its checks: {file: (hash, "card" or "model")}."""
    entries = (json.loads(l) for l in lines if l.strip())
    latest = {}
    for e in entries:
        if e.get("hash") and e.get("passed"):
            # A kept file is the same version again, so it keeps its maker.
            by = latest[e["file"]][1] if e.get("kept") and e["file"] in latest else e.get("by", "model")
            latest[e["file"]] = (e["hash"], by)
    return latest


def main():
    latest = latest_versions((ROOT / "spec" / "runs.jsonl").read_text().splitlines())
    bad = 0
    files = sorted(p for p in (ROOT / "src").rglob("*") if p.is_file())
    for p in files:
        rel = p.relative_to(ROOT).as_posix()
        version, by = latest.get(rel, (None, ""))
        good = version == file_hash(p.read_bytes())
        bad += not good
        print(f"{'NOT BUILT FROM A CARD' if version is None else 'CHANGED AFTER ITS BUILD' if not good else 'built from its card' if by == 'card' else 'model-written':25} {rel}")
    print(f"{len(files) - bad} of {len(files)} files under src/ match their last build from a card.")
    return 1 if bad or not files else 0


if __name__ == "__main__":
    sys.exit(main())
