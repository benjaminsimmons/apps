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

1. **Start a fresh reviewer subagent** (read-only), after the feature's cards are built and every check
   passes. Give it the release's diff (`git diff origin/<base>...HEAD`) and the in-app documentation
   cards for every app the release touches, and for the app list when the change is shared:
   - `*GuideView.md` and `*HowItWorksView.md` (user guide and how it works, per app);
   - `planner-ForAiView.md` and `planner-SummaryView.md` (the pages for Claude);
   - each app's `*SettingsView.md` and `shared-SettingsView.md` (the Gemini and storage help text);
   - `home-PrivacyPage.md` and `home-Launcher.md`.

   Ask it to list every sentence that is now wrong, missing or out of date, with the card, line and
   what the code does instead. Have it write the list to a scratchpad file and read the file.
2. **Fix each item in its card and test**, never in `src/` (Qwen builds them through the queue as usual).
   Nothing found is a valid result: say so in the report.
3. **For a main release**, the review covers everything merged into `integration` since the last
   main release, not only the last branch.

## The change log

The entries live in `changelog.json` at the top of the repository and show on the What changed page
(`#/changes`). One entry per release:

- `edition` `test` or `main`; `date` the day of the merge, `YYYY-MM-DD`.
- `version`: the number the version line will show once the release is live. Pull requests merge with a
  merge commit, so it is the number of commits in both branches plus that merge commit. Commit the entry
  last, so work it out with the entry commit counted too:
  `echo $(( $(git rev-list --count origin/<base> HEAD) + 2 ))`, where `<base>` is `integration` or `main`.
  Nothing may be committed to the branch after it.
- `changes`: one line each, in plain words a user would follow, per app (`planner`, `trip`, `menu`,
  `exercise`), or `all` for every app and the app list. Say what the user can now do or see, not how it
  was built. No backlog numbers or code names.
- A main release adds a `main` entry summing up the test releases it brings across.

`tests/shared-changelog.test.ts` checks the file; run it after editing.

## Order of a release

1. Cards built, every check passing (typecheck, lint, build, secrets, unit tests, browser tests,
   `python3 spec/provenance.py`).
2. The guides review, and its fixes built and checked.
3. The change log entry, committed last.
4. Push, pull request, merge (test version: as the plan approved; main version: only on Ben's word).
5. **After it is live**, open the site and check that the version line shows the number in the entry.
   If it does not (something landed in between), correct the entry in the next release.
6. **After every merge into `integration`, email Ben** once the test site has published: what the release
   brings (the change log lines), the version number, and the test site link. Pre-approved, no need to ask.
   Ben's rule, 2026-12-13.
