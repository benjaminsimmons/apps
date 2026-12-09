# planner HowItWorksView.tsx

**File:** `src/planner/HowItWorksView.tsx`
**Tests:** `tests/planner-HowItWorksView.test.tsx`
**Depends on:** none

## Purpose
"How Planner works", for someone who wants to know where their tasks go and who can see them, in everyday words.

## Interface
```ts
import type { JSX } from 'react'

export const HOW_SECTIONS: string[]

export function HowItWorksView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `How Planner works`.
- **sections**: `HOW_SECTIONS` is, in order: `Where your tasks are kept`, `What needs the internet`, `Who can see your tasks`, `Keeping a phone and a computer in step`, `Reminders`, `The AI helper`, `Working with Claude`. Each is an `<h2>` followed by one or two `<p>`s.
- **content**: in its own words, each section says at least:
  Where your tasks are kept: in this browser on this device unless you choose a folder or your own Google Drive in Settings; there is no Planner server and no account.
  What needs the internet: only opening Planner for the first time, Google Drive, and the AI helper; everything else works offline.
  Who can see your tasks: only you, and anyone who can use your device or your Drive; the people who make Planner never see them.
  Keeping a phone and a computer in step: both save to the same Google Drive or folder; when both changed the same task, the most recent change is kept.
  Reminders: Planner makes a calendar file and your own calendar app shows the alert.
  The AI helper: optional; it uses your own Gemini key from Google; only the task's name and notes are sent to Google, only when you press `Suggest steps with Gemini`.
  Working with Claude: Claude can use Planner's screens in your browser when you ask it to; it has no other way in.
- **plain-words**: the page never uses these words: `JSON`, `API`, `OAuth`, `localStorage`, `PWA`.

## Out of scope
Links, diagrams.
