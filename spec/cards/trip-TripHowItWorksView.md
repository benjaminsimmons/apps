# trip TripHowItWorksView.tsx

**File:** `src/trip/TripHowItWorksView.tsx`
**Tests:** `tests/trip-TripHowItWorksView.test.tsx`
**Depends on:** none

## Purpose
How the Trip planner works behind the screens, in plain words: where trips are kept, who can see them, and what
the optional AI helper sends.

## Interface
```ts
import type { JSX } from 'react'

export const TRIP_HOW_SECTIONS: string[]

export function TripHowItWorksView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `How Trip planner works`.
- **content**: the text is exactly this, in `HOW` (an array of `{ heading: string; paragraphs: string[] }`, not exported). The page renders each section as its own `<section key={heading}>` (never a `<div>`) holding an `<h2>` followed by one `<p>` per paragraph, so every paragraph is a direct child of a `<section>`. `TRIP_HOW_SECTIONS` is `HOW.map((s) => s.heading)`.
  Where your trips are kept:
    - In this browser on this device, unless you choose a folder or Google Drive in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs your trips to your other computers. There is no Trip planner server and no account.
    - The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.
    - Google Drive asks you to sign in again from time to time. When it does, press "Reconnect Google Drive"; until then your changes are not saved there.
    - Trip planner keeps its own file, separate from the other apps', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-trip-planner.json.
  What needs the internet:
    - Only opening Trip planner for the first time, Google Drive if you choose it, and the AI helper. Everything else works offline.
  Who can see your trips:
    - Only you, and anyone who can use your device, your synced folder or your Google account. The people who make Trip planner never see your trips.
  The AI helper:
    - It is optional and uses your own Gemini key from Google. Only the email you paste is sent to Google, and only when you press "Read the email". Nothing is saved until you press "Save booking". The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.
    - "Ask an AI" sends Gemini only the parts you tick under "What it may see", and only when you press a Gemini button. A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Undo" puts back what "Apply Gemini's changes" changed and removes what it added.
  Backups:
    - A backup is one file holding every trip, booking and to-do. Restoring it brings every trip in it back as it was, and keeps any trips that are not in it.
  Working with Claude:
    - Claude never sees your trips by itself. When you give it the prompt from "Import and export", it reads your booking emails and writes a trip for you to paste in.
- **plain-words**: the page never uses these words: `JSON`, `API`, `OAuth`, `localStorage`, `PWA`.

## Out of scope
Links, diagrams.
