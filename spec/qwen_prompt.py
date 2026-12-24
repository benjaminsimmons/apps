"""The prompt spec/qwen_build.py gives the model: the card with its dependencies, tests and a passing example."""

import re

from build_helpers import file_hash, passing_versions


def task_text(root, card, target, tests, deps, exports, example=None):
    """The card with everything it needs: its dependencies (their exports where given, else in full), its tests,
    and an example (path, text) of a passing file of the same kind, when there is one."""
    context = "".join(f"\n\n--- {d} (already written{'; only what it exports is shown' if d in exports else ''}; import from it, "
                      f"do not change it) ---\n{exports.get(d) or (root / d).read_text()}" for d in deps)
    test_text = "".join(f"\n\n--- {t} (the tests your file must pass) ---\n{(root / t).read_text()}" for t in tests)
    # Only real files in tests/: a test may also quote an import line from the source it checks.
    helpers = sorted({h for t in tests for h in re.findall(r"from '\./([\w.-]+\.ts)'", (root / t).read_text())
                      if (root / "tests" / h).is_file()})
    test_text += "".join(f"\n\n--- tests/{h} (made-up sample data the tests use) ---\n{(root / 'tests' / h).read_text()}" for h in helpers)
    if example:
        test_text += (f"\n\n--- {example[0]} (an example of a file of this kind that passes its checks: follow its style, "
                      f"do not copy it) ---\n{example[1]}")
    return f"Write the file `{target}` described by this spec card.\n\n{card}{context}{test_text}"


def passing_files(root, log, skip):
    """Every file whose current version passed its checks, by runs.jsonl, apart from those in `skip`: {path: text}."""
    found = {}
    for f, hashes in passing_versions(log).items():
        p = root / f
        if f not in skip and p.is_file() and file_hash(data := p.read_bytes()) in hashes:
            found[f] = data.decode(errors="replace")
    return found
