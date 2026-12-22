"""spec/provenance.py: its report puts the files that fail last, so a check output cut to its end still names them."""

import provenance

GOOD, BAD = "h-good", "h-bad"


def test_the_files_that_fail_come_last_just_before_the_count():
    latest = {"src/a.ts": (GOOD, "card"), "src/b.ts": (GOOD, "card"), "src/c.ts": (GOOD, "model")}
    hashes = {"src/a.ts": GOOD, "src/b.ts": BAD, "src/c.ts": GOOD, "src/d.ts": GOOD}
    lines, bad = provenance.report(sorted(hashes), latest, hashes.get)
    assert bad == 2
    assert lines == ["built from its card       src/a.ts",
                     "model-written             src/c.ts",
                     "CHANGED AFTER ITS BUILD   src/b.ts",
                     "NOT BUILT FROM A CARD     src/d.ts",
                     "2 of 4 files under src/ match their last build from a card."]


def test_when_every_file_matches_nothing_is_marked():
    latest = {"src/a.ts": (GOOD, "card")}
    lines, bad = provenance.report(["src/a.ts"], latest, lambda f: GOOD)
    assert bad == 0 and lines[-1] == "1 of 1 files under src/ match their last build from a card."
