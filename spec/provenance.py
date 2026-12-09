"""Proves every file under src/ is exactly what the local model last wrote for it.

Reads spec/runs.jsonl (written by spec/qwen_build.py) and fails if any file under src/ has no
model-written version, or differs from the latest one. Run: python3 spec/provenance.py
"""

import hashlib, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
latest = {}
for line in (ROOT / "spec" / "runs.jsonl").read_text().splitlines():
    e = json.loads(line)
    if e.get("hash"):
        latest[e["file"]] = e["hash"]

bad = 0
files = sorted(p for p in (ROOT / "src").rglob("*") if p.is_file())
for p in files:
    rel = p.relative_to(ROOT).as_posix()
    actual = hashlib.sha256(p.read_bytes()).hexdigest().translate(str.maketrans("0123456789", "ghijklmnop"))
    if rel not in latest:
        print(f"NOT WRITTEN BY THE MODEL  {rel}")
        bad += 1
    elif latest[rel] != actual:
        print(f"CHANGED AFTER THE MODEL   {rel}")
        bad += 1
    else:
        print(f"model-written             {rel}")
print(f"{len(files) - bad} of {len(files)} files under src/ match the model's last version.")
sys.exit(1 if bad or not files else 0)
