# Apps

Free web apps that run in your browser and keep your data where you choose: on this device,
in a folder you pick, or in your own Google Drive. There is no server and no account with us.
Each app installs on its own, with its own icon, and works offline: the Install page (linked at the
foot of every page, and on each app's card) has the steps. When a new version is ready, a notice with a Reload button says so.

**The apps:**

- **Planner:** to-do lists, "My Day", reminders through your calendar and repeating tasks, with
  optional areas, priorities and Focus plans.
- **App Builder:** for building software with AI agents, over the same tasks file as Planner: start work,
  approve builds, plan and review sprints, and release.
- **Trip planner:** every booking for a trip, day by day, with a countdown and what is still to book.
- **Menu planner:** meals, a shopping list by shop and aisle, and a week ordered by best-before dates.
- **Exercise planner:** an exercise library, weekly plans, logged sets and progress.
- **Retirement planner:** the pay needed to retire at a chosen age, what earning more or less does, and saved scenarios.

Every app can share chosen parts with another person through Google Drive (Settings, "Share with
someone"): you tick the lists, meals, plans, trips or scenarios each person gets, and they get a file
holding only those. Changes go both ways: the newest wins, or one person accepts or refuses them.

Where your data is kept is one choice in Settings for every app (an app added from Safari to a Dock or home screen
keeps its own). A folder you pick is
remembered; after a reload the browser may ask you to open it again.

## Using it

Open the apps' web address, pick an app, and start. Each app has a user guide and a
"How it works" page inside it, and the "What changed" page lists what is new in each version.

- **Your data** stays on your device or in storage you own. We never see it. In Google Drive each
  app's file is named with your Google address, such as `you@gmail.com-menu-planner.json`.
- **AI is optional.** Some features can use Google's Gemini model with your own free key
  (from Google AI Studio). The key is kept in your browser and, if you use Google Drive, in a
  hidden folder of your own Drive. It is sent only to Google.
  Every app works without one.
- **Works with Claude.** Planner has a plain-text page for AI assistants and "Ask Claude" buttons,
  and Trip planner can hand Claude a prompt to turn booking emails into a trip, so an assistant
  driving your browser can use them for you.

## No warranty

These apps are provided as they are, with no warranty. Keep your own backups with
"Download backup" on each app's "Import and export" page (App Builder's tasks are in Planner's backup). See [LICENSE](LICENSE).

## Where it is published

- **Main version:** https://benjaminsimmons.github.io/apps/ (the `main` branch).
- **Test version:** https://benjaminsimmons.github.io/apps/test/ (the `integration` branch). It says
  "Test version" at the top, and saves under its own names in the browser and in Google Drive, so
  trying it never changes what the main version has saved.
- **Each app** has its own address below either one, such as `/apps/menu/` or `/apps/test/planner/`, and installs
  from there on its own. Links from before, such as `/apps/#/menu`, go on to it.

New work is merged into `integration` first and tried on the test version. A pull request from
`integration` into `main` publishes it to the main version. `.github/workflows/pages.yml` builds both.
Every merge adds an entry to `changelog.json` (the changes in plain words, and the new version of
each app it touches); the build fails if a version number skips a step.

## For developers

React, TypeScript and Vite; tests with Vitest and Playwright.

```
npm ci
npm run dev        # local development
npm test           # unit tests
npx playwright test
npm run build
```

The code under `src/` is built from the spec cards in `spec/cards/`: from the exact code in a card,
or by a local open-source model (Qwen3-Coder) when the card has none; `python3 spec/provenance.py` checks that. See `spec/STANDARD.md`.

### Keeping secrets out

This repository is public, so no key, token or password may ever be committed.
`npm ci` switches on a git hook (`.githooks/pre-commit`) that refuses a commit carrying one,
and the "Secrets check" workflow fails any pull request that does; `npm run secrets` checks
every file by hand. The scanner is `scripts/check_secrets.py`, with its tests beside it. It
names the file, line and kind of secret, never the secret itself.

Your own keys for local testing go in `.env.local`, which git ignores (`*.local`). `GEMINI_TEST_KEY=` there fills in
the Gemini key on `npm run dev` only: `vite.config.ts` passes it to the dev server, never to a
build or the tests. Never give it a `VITE_` name: Vite copies every `VITE_` value into the built site. The one `VITE_` key
is `VITE_PICKER_KEY`, Google's file picker browser key, which is meant to be public: Google restricts it to
the Picker and these sites. The build reads it from the `PICKER_KEY` repository secret; without it,
accepting a shared app fails. The scanner
refuses any `.env` file except `.env.example`.

`scripts/save_gemini_key_to_drive.py` saves `GEMINI_TEST_KEY` from `.env.local` into the hidden
settings file in your Google Drive (the test version's by default, the main version's with
`--main`), so the apps pick the key up when you sign in with Google Drive. You sign in yourself in
the browser, and the key is never printed. Its tests are beside it.
