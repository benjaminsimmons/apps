# Apps

Free web apps that run in your browser and keep your data where you choose: on this device,
in a folder you pick, or in your own Google Drive. There is no server and no account with us.
Install them to your phone or computer's home screen, and they work offline.

**First app: Planner.** A simple to-do app for everyday tasks: lists, "My Day", important and
planned tasks, steps, due dates, reminders through your calendar, and repeating tasks. Extra
planning features (areas, priorities and Focus plans) can be switched on in settings.

## Using it

Open the apps' web address, pick an app, and start. Each app has a user guide and a
"How it works" page inside it, and the "What changed" page lists what is new in each version.

- **Your data** stays on your device or in storage you own. We never see it.
- **AI is optional.** Some features can use Google's Gemini model with your own free key
  (from Google AI Studio). The key is kept in your browser and sent only to Google.
  Every app works without one.
- **Works with Claude.** Each app has plain-text pages and "Ask Claude" buttons, so an AI
  assistant driving your browser can use the app's screens for you.

## No warranty

These apps are provided as they are, with no warranty. Keep your own backups with the
Export button in each app. See [LICENSE](LICENSE).

## Where it is published

- **Main version:** https://benjaminsimmons.github.io/apps/ (the `main` branch).
- **Test version:** https://benjaminsimmons.github.io/apps/test/ (the `integration` branch). It says
  "Test version" at the top, and saves under its own name in the browser, so trying it never
  changes what the main version has saved.

New work is merged into `integration` first and tried on the test version. A pull request from
`integration` into `main` publishes it to the main version. `.github/workflows/pages.yml` builds both.

## For developers

React, TypeScript and Vite; tests with Vitest and Playwright.

```
npm ci
npm run dev        # local development
npm test           # unit tests
npx playwright test
npm run build
```

The code under `src/` is written by a local open-source model (Qwen3-Coder) from the spec
cards in `spec/cards/`; `python3 spec/provenance.py` checks that. See `spec/STANDARD.md`.

### Keeping secrets out

This repository is public, so no key, token or password may ever be committed.
`npm ci` switches on a git hook (`.githooks/pre-commit`) that refuses a commit carrying one,
and the "Secrets check" workflow fails any pull request that does; `npm run secrets` checks
every file by hand. The scanner is `scripts/check_secrets.py`, with its tests beside it. It
names the file, line and kind of secret, never the secret itself.

Your own keys for local testing go in `.env.local`, which git ignores (`*.local`). `GEMINI_TEST_KEY=` there fills in
the Gemini key on `npm run dev` only: `vite.config.ts` passes it to the dev server, never to a
build or the tests. Never give it a `VITE_` name: Vite copies every `VITE_` value into the built site. The scanner
refuses any `.env` file except `.env.example`.
