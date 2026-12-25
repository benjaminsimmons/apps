"""Adds a rule learned from a fix to spec/BUILDER.md, the instructions every model build starts with.

Usage: python3 spec/builder_rule.py "<rule>"

Every fix Claude makes to a file the local model could not build becomes one rule, so the next build avoids the
mistake. A rule already there is not added again.
"""

import pathlib, sys

BUILDER = pathlib.Path(__file__).resolve().parent / "BUILDER.md"
RULES_HEADING = "Rules learned from fixes (each one is a mistake an earlier build made and a fix had to correct):"


def add_rule(text, rule):
    """`text` with `rule` as the last line under the rules heading (added at the end when missing), unless it is there."""
    rule = " ".join(rule.split()).removeprefix("- ")
    if not rule:
        raise ValueError("a rule needs some text")
    lines = text.rstrip("\n").split("\n")
    if RULES_HEADING not in lines:
        lines += ["", RULES_HEADING]
    start = end = lines.index(RULES_HEADING) + 1
    while end < len(lines) and lines[end].startswith(("- ", "  ")):
        end += 1
    if f"- {rule}" in lines[start:end]:
        return text
    return "\n".join(lines[:end] + [f"- {rule}"] + lines[end:]) + "\n"


def main(args=None, builder=BUILDER):
    args = sys.argv[1:] if args is None else args
    if len(args) != 1:
        print(__doc__.strip().splitlines()[2])
        return 2
    old = builder.read_text()
    new = add_rule(old, args[0])
    builder.write_text(new)
    print("The rule is already in " + builder.name if new == old else "Added to " + builder.name + ": - " + " ".join(args[0].split()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
