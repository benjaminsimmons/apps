"""The failing tests a build broke that belong to no card of its work order. The builder may only change its own
cards' files, so such a failure goes back to the cards author, who adds the card that owns the test or changes it."""

import pathlib, re

from build_helpers import card_fields

FAILING = (re.compile(r"\bFAIL\s+((?:tests|e2e)/[\w./-]+?\.(?:test|spec)\.tsx?)\b"),     # vitest
           re.compile(r"^\s*\d+\)\s+(e2e/[\w./-]+?\.spec\.ts):\d+", re.M),               # playwright
           re.compile(r"\bFAILED\s+(spec/test_\w+\.py)"))                                # pytest


def failing_files(text):
    """Every test file the output says failed, in the order first named."""
    found = [m.group(1) for pattern in FAILING for m in pattern.finditer(text or "")]
    return list(dict.fromkeys(found))


def owned(card_paths):
    """The test files the cards name on their Tests lines."""
    return {t for p in card_paths if pathlib.Path(p).exists() for t in card_fields(pathlib.Path(p).read_text())[1]}


def outside(text, card_paths):
    """The failing test files no card of the work order owns."""
    mine = owned(card_paths)
    return [f for f in failing_files(text) if f not in mine]


def note(files):
    return (f"the build broke tests no card in this work order owns: {', '.join(files)}. Add the card that owns each "
            "to the work order, or change the screen so the test still passes; the builder may not change them.")
