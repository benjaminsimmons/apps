# Apps

Free web apps that run in your browser and keep your data where you choose: on this device,
in a folder you pick, or in your own Google Drive. There is no server and no account with us.
Install them to your phone or computer's home screen, and they work offline.

**First app: Planner.** A simple to-do app for everyday tasks: lists, "My Day", important and
planned tasks, steps, due dates, reminders through your calendar, and repeating tasks. Extra
planning features (areas, priorities and Focus plans) can be switched on in settings.

## Using it

Open the apps' web address, pick an app, and start. Each app has a user guide and a
"How it works" page inside it.

- **Your data** stays on your device or in storage you own. We never see it.
- **AI is optional.** Some features can use Google's Gemini model with your own free key
  (from Google AI Studio). The key is kept in your browser and sent only to Google.
  Every app works without one.
- **Works with Claude.** Each app has plain-text pages and "Ask Claude" buttons, so an AI
  assistant driving your browser can use the app's screens for you.

## No warranty

These apps are provided as they are, with no warranty. Keep your own backups with the
Export button in each app. See [LICENSE](LICENSE).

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
