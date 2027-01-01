---
name: apps-release
description: Release the apps to the test version (merge into integration) or the main version (merge integration into main) with the change log and every in-app guide brought up to date first. Use before merging any pull request into integration or main in this repository, and whenever Ben asks to release, publish, ship or deploy an app, or to update the change log or the guides. Triggers: "release", "publish", "merge to main", "put it on the test site", "push to production", "update the change log", "update the guides".
---

# Releasing the apps

Every release, to the test version or to the main version, does two things before it merges:
adds its entries to the change log, and brings every user guide and documentation page in the app
up to date after a reviewer agent has checked them. A release that skips either is not finished.
Why: Ben's rule, 2026-12-13, #273 (Apps release routine: update the change log, and review and
update every guide in the app).

## The two kinds of release

- **Test version:** a pull request from a work branch into `integration`. Published at
  https://benjaminsimmons.github.io/apps/test/.
- **Main version:** a pull request from `integration` into `main`. Published at
  https://benjaminsimmons.github.io/apps/. Merging into `main` is Ben's call, every time.

## The guides review

1. **`spec/release_branch.py --release` runs it** before its checks: a fresh, read-only Claude
   (`spec/guides_review.py`) reads what the branch changes and every in-app guide, and lists each sentence that is now
   wrong or missing. To see the list sooner, run `python3 spec/guides_review.py`. The answer is kept until `src/` or
   `public/` changes, so the release does not pay for it twice.
2. **Fix each item in its file and test**, record the files (`work_brief.record`), commit, and run it again.
   When every item left is a mistake by the reviewer, release with `--guides-checked "<why>"`.
   Nothing found is a valid result: say so in the report.
3. **For a main release**, the review covers everything merged into `integration` since the last
   main release, not only the last branch.

## Plan the guides with the features, not after them

A goal brief or sprint plan for app features lists, under each feature, the in-app wording it changes:
the app's guide (`*GuideView.tsx`), How it works (`*HowItWorksView.tsx`), the page for Claude
(`src/planner/ForAiView.tsx`), Settings help, the Privacy page, and the published file format
(`public/schemas/*.schema.json`) when the saved data gains a field. Those changes are
built with the feature, so the release's guides review above is a
check that finds little, not a second round of work.
Why: on 2026-12-16 the guides review found 16 out-of-date sentences across five pages, and a file format
that rejected the new fields, only after all eight features were built (#355 (Apps goal briefs: plan the
guide and help page changes with each feature)).

## The change log and version numbers

The entries live in `changelog.json` at the top of the repository and show on the What changed page
(`#/changes`); the versions also show at the foot of every page. One entry per release:

- `edition` `test` or `main`.
- `time`: when it merges, an ISO time with its offset, for example `2026-12-13T09:00:01+10:00`.
  Write the time just before the merge, and correct it in the next release if it is far out.
- `versions`: the new version of each line the release changes. The lines are `planner`, `builder`, `trip`, `menu`,
  `exercise`, `retirement`, and `platform` (the shared code every app uses: the app list, storage, Google Drive, the menu and
  layout, the change log page). A test release raises each changed line by exactly one step from its last version:
  - **patch** for fixes and wording (1.1.0 to 1.1.1);
  - **minor** for something new the user can do (1.1.1 to 1.2.0);
  - **major** only when saved data must be converted to a new shape (1.27.3 to 2.0.0).
  A new app starts at 1.0.0. A main release gives no new numbers: it lists each line's latest test version that
  it brings across. `tests/shared-changelog.test.ts` refuses a number that is not the next step.
- `build`: the commit count the version line will show once it is live. Pull requests merge with a merge commit,
  so with the entry committed last it is `echo $(( $(git rev-list --count origin/<base> HEAD) + 2 ))`, worked out
  before that commit, where `<base>` is `integration` or `main`. Nothing may be committed after it.
- `changes`: one line each, in plain words a user would follow, each once, under the app it is for. A line in `versions` may have no change
  of its own, when a change also touched shared code. Say what
  the user can now do or see, not how it was built. No backlog numbers or code names.

Run `npx vitest run tests/shared-changelog.test.ts` after editing.

## Order of a release

**A test release of a branch Claude built by hand is one command**, run in the branch's own checkout after
Ben's yes: `python3 spec/release_branch.py <notes.json> --release`. It does every step below except the
Planner ticks and restarting the build queue, which it asks for when needed. Without
`--release` it is a practice run that only reads. The notes' form is at the top of the script. The steps, for a main
release or when the command stops part way (once it has committed the change log entry it cannot be run again, so do the rest by hand):

1. Everything built and recorded, every check passing (typecheck, lint, build, secrets, unit tests, browser tests,
   `python3 spec/provenance.py`).
2. The guides review, and its fixes built and checked.
3. The change log entry, committed last.
4. Push, pull request, merge (test version: as the plan approved; main version: only on Ben's word).
5. **After it is live**, open the site and check that the version line shows the build number and versions in the entry.
   If it does not (something landed in between), correct the entry in the next release.
6. **Attach Claude's edit tool to the release**, so the tool always matches the app version it shipped with.
   On the merged commit (`git checkout origin/<base>` in a clean worktree), run `npm run edit-tool`, then
   `gh release create <edition>-build-<build> dist-tools/planner-edit.mjs public/claude/SKILL.md --target <merge commit> --title "<edition> build <build>"
   --notes "<the change log lines>"`, adding `--prerelease` for a test release. The file runs on plain Node:
   `node planner-edit.mjs show|prepare|write ...` (see the top of `scripts/planner_edit.ts`).
   The site serves the same two files at `claude/planner-edit.mjs` (built by `vite.config.ts`) and
   `claude/SKILL.md`, linked from the page for AI assistants; after the release, check both download.
7. **After every merge into `integration`, Ben is emailed**: what the release brings (the change log lines), the build
   number and the test site link. Pre-approved, no need to ask. Ben's rule, 2026-12-13. The release commands send it
   themselves (`spec/release_email.py`) once Ben has set it up; when a line says `Email Ben: ...`, send it with the Gmail connector.
8. **The training videos.** The release says when one is out of date. Its script is `e2e/training-video/<name>.txt`, and the
   browser tests follow it, so a name that changed in the app is already put right there. Make the video again with
   `npm run build && npm run training-video -- <name>`; it goes in `training-videos/`, with what to paste into YouTube. Ben uploads it.

## Learnings

  A line that finished a Planner task also has `task`, its exact title: What changed then links the line to the task, for the person who has it.
- 2026-12-16, sprint "Apps 2026-12-13": the guides review ran after all eight features were built and
  found 16 out-of-date sentences, plus a published file format that rejected the new fields. Fixing
  them took a second round of builds. Hence "Plan the guides with the features" above.
