---
name: apps-architecture
description: How the apps are split into files - small, decoupled modules, one home for each behaviour, shared code in one file instead of copies. Use before writing or changing any file or test in this repo, before adding a file, when a file passes about 150 lines, when Qwen keeps failing on a big file, and whenever the same code or helper appears twice. Triggers: "split this", "refactor", "duplicate", "this file is too big", "Qwen keeps failing", "where should this go".
---

# Small, decoupled files (Ben's rule, 2026-12-16)

Every file does one job, is small, and depends on as little as it can. Code that exists twice is
moved into one file and imported. This is architecture, not tidiness: a model changing a big file drops rules.

Why: on 2026-12-16 a single 760-line stylesheet failed six Qwen tries in a row, each one dropping old rules while
adding one new rule. Split into three files, every part passed first time.

## The rules

- **One job per file.** A file holds one component, one hook or one group of pure functions about
  one thing (`estimates.ts` is sizes and tokens; `focus.ts` is Focus plans). If its Purpose needs
  "and" between two unrelated things, it is two files.
- **Small.** Aim for under 150 lines of code. Past that, split
  before adding more: by app, by feature, or into a pure module plus the component that shows it.
- **Pure logic apart from screens.** Rules, parsing, totals and data changes go in a `.ts` module
  with plain tests; components only show data and call handlers. A component never holds a rule a
  test would want to check on its own.
- **Depend downwards only.** types, then pure logic, then hooks, then components, then the page.
  No file imports one above it, and no two files import each other.
- **One home per behaviour, no copies.** When code, a helper or a constant is needed a second time,
  move it into one file (`src/shared/` across apps, the app's own folder within one app, a
  `tests/*-helpers.ts` file for test code) and import it from both places, in the same change.
  Never copy and adjust. A brief says which export to reuse, by name.
- **Narrow interfaces.** Pass a component what it shows and the handlers it calls, not the whole
  app state. Prefer a callback that returns a result (`onRefresh(): Promise<string>`) over a
  component reaching into a hook.
- **A new field is one change in one place.** Add it to `types.ts`, check it in the one module that
  owns it, and show it through that module's helpers, so screens never repeat the logic.

## When a build fails because a file is big

Split the file along the lines above, with its tests split the same way; do not keep retrying the build.

## Related

`spec/work_brief.py` (what a brief must hold), `QWEN.md` (what Qwen is always told), the `apps-release` skill (before any merge).

## Learnings

- 2026-12-16, sprint "Apps 2026-12-13": a 760-line stylesheet failed nine tries across two runs, each dropping old
  rules; split into four parts, three built first time. An example in the instructions that contradicts their own rules
  fails over and over too: change the example with the rule, every time.
