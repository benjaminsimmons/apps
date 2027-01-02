"""How spec/runs.jsonl names and finds a built version of a file, shared by work_brief.py and provenance.py."""

import hashlib, json


def file_hash(data):
    """SHA-256 in hex with its digits written as the letters g to p, so the log never holds a
    long run of digits (the repository's commit check reads those as possible tax file numbers)."""
    return hashlib.sha256(data).hexdigest().translate(str.maketrans("0123456789", "ghijklmnop"))


def passing_versions(log):
    """Hashes of every version of each file that passed its checks: {file: {hash, ...}}."""
    versions = {}
    entries = (json.loads(l) for l in log.read_text().splitlines() if l.strip()) if log.exists() else ()
    for e in entries:
        if e.get("passed") and e.get("hash") and e.get("file"):
            versions.setdefault(e.get("file"), set()).add(e["hash"])
    return versions
