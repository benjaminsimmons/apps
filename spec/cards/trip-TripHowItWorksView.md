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
    - In this browser on this device, unless you choose a folder in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs your trips to your other computers. There is no Trip planner server and no account.
    - Trip planner keeps its own file, separate from Planner's, so the two apps never mix.
  What needs the internet:
    - Only opening Trip planner for the first time, and the AI helper. Everything else works offline.
  Who can see your trips:
    - Only you, and anyone who can use your device or your synced folder. The people who make Trip planner never see your trips.
  The AI helper:
    - It is optional and uses your own Gemini key from Google. Only the email you paste is sent to Google, and only when you press "Read the email". Nothing is saved until you press "Save booking".
  Backups:
    - A backup is one file holding every trip, booking and to-do. Restoring it brings every trip in it back as it was, and keeps any trips that are not in it.
  Working with Claude:
    - Claude never sees your trips by itself. When you give it the prompt from "Import and export", it reads your booking emails and writes a trip for you to paste in.
- **plain-words**: the page never uses these words: `JSON`, `API`, `OAuth`, `localStorage`, `PWA`.

## Out of scope
Links, diagrams.
