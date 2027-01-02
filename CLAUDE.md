# Apps: instructions for Claude

Free, server-free progressive web apps on GitHub Pages. First app: Planner.
The design is in the owner's notes (`Computing/_notes/personal-app-platform.md`).

## How code is written here

- **New work is built from a brief** (`spec/work_brief.py`): Claude writes one page saying what to build and every case
  under "Done when", Qwen builds it and its tests with Qwen Code (`spec/qwen_code.py`), and Claude reads the change once.
  The same goes for work Claude builds here: edit `src/` directly, then record the files with
  `work_brief.record(".", "<exact task title>", "claude")`, so `python3 spec/provenance.py` passes. Ben's choice, 2026-12-26.
- **While building, run only the tests for what you changed** (`npx vitest related --run <files>`, that change's
  browser or `spec/` tests), with types and lint. The full suites run once, when the work is finished and ready to
  release: the build queue and `spec/release_branch.py` run every check themselves.
- **Small, decoupled files, no copies.** One job per file, under about 150 lines, pure logic apart from
  screens, and code needed twice moved into one file and imported. Read the `apps-architecture` skill
  (`.claude/skills/apps-architecture/SKILL.md`) before adding or changing a file.
- **Plan each feature's guide and help wording with its code**, in the same brief (the `apps-release`
  skill, "Plan the guides with the features").

## Rules for every app

- **Code first.** Every feature works with code only. Gemini (the user's own key) is an optional
  extra, used only for free text or images; say which step needs it.
- **Reuse `src/shared/`** for storage, import and export, Gemini, routing and downloads.
  A script or helper needed twice moves into `src/shared/` with a test.
- **No server, no secrets, no real personal data** anywhere in the repository; all sample
  and test data is made up.
- **No Gmail.** Email data comes in through import, the paste-in import box, or an "Ask Claude" prompt.
- **Built for Claude through the screens:** a link for every view, a plain-text summary page,
  a "for AI" page listing links and import formats, labelled controls, text beside every chart,
  no hover-only or drag-only controls.
- **Published only with a user guide and a how-it-works page**, in the same pull request.
- **Every release keeps the change log and the guides current.** Before any merge into `integration`
  or `main`: a reviewer agent checks every in-app guide and documentation page against the change, the
  fixes are built, and the release adds its entry to `changelog.json` (the What changed page). The steps
  are in the `apps-release` skill (`.claude/skills/apps-release/SKILL.md`).
