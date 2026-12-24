# exercise ExerciseHowItWorksView.tsx

**File:** `src/exercise/ExerciseHowItWorksView.tsx`
**Tests:** `tests/exercise-ExerciseHowItWorksView.test.tsx`
**Depends on:** none

## Purpose
How the Exercise planner works behind the screens, in plain words: where plans are kept, why exercise types and
templates are data rather than code, how progress is worked out, and what the optional AI helper sends.

## Interface
```ts
import type { JSX } from 'react'

export const EXERCISE_HOW_SECTIONS: string[]

export function ExerciseHowItWorksView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `How Exercise planner works`.
- **content**: the text is exactly this, in `HOW` (an array of `{ heading: string; paragraphs: string[] }`, not exported). The page renders each section as its own `<section key={heading}>` (never a `<div>`) holding an `<h2>` followed by one `<p>` per paragraph, so every paragraph is a direct child of a `<section>`. `EXERCISE_HOW_SECTIONS` is `HOW.map((s) => s.heading)`.
  Where your plans are kept:
    - In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Exercise planner server and no account.
    - The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.
    - Google Drive asks you to sign in again from time to time. When it does, press "Reconnect Google Drive"; until then your changes are not saved there.
    - Exercise planner keeps its own file, separate from the other apps', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-exercise-planner.json.
  Exercises, types and templates are yours to change:
    - What an exercise counts comes from its type, and a type is something you can add yourself, not something built into the app. Templates are ready-made plans the app comes with; using one copies it into your own plans.
    - Deleting an exercise takes it out of your plans but keeps its logged sets, so tidying up never loses your history.
  How progress is worked out:
    - For each day you logged an exercise, the app takes the best set, judged by the first thing its type counts. The line joins those days in order, evenly spaced, and the sentence beside it says where you started, where you are now and your best.
  What needs the internet:
    - Only opening Exercise planner for the first time, Google Drive if you choose it, and the AI helper. Everything else works offline.
  The AI helper:
    - It is optional and uses your own Gemini key from Google. Only what you write, the names of your exercises, the names of your exercise types with what each counts, and, when you change a plan, that plan's days, sets and targets are sent, and only when you press "Ask Gemini" or "Write with Gemini". The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.
    - The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your plans, exercises and the last four weeks of logs). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.
    - "Update with an AI" on a plan's page sends nothing by itself. "Send to Gemini" sends the prompt you can read under "The prompt": what you wrote, that plan, your exercises with their types, and the last four weeks of logs. "Copy the prompt" sends nothing, and "Open in Claude" puts the prompt in a claude.ai address. The answer is checked as a draft is, and nothing is saved until you import the days you ticked, as a new version of the plan beside the old one.
    - A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini's changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.
    - The app checks Gemini's answer. In a plan draft, anything that names an exercise you do not have, or a day or number that does not make sense, is left out, and you are told how many. Suggested exercises must use one of your types and a name you do not already have, and at most five are shown. Nothing is saved until you press the button under the draft or under the suggestion.
  Backups:
    - A backup is one file holding every exercise, type, plan and logged set. Restoring it brings everything in it back as it was, and keeps anything that is not in it.
- **plain-words**: the page never uses these words: `JSON`, `API`, `OAuth`, `localStorage`, `PWA`.

## Out of scope
Links, diagrams.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      'The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your plans, exercises and the last four weeks of logs). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.',
      'A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini\'s changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.',
=======
      'The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your plans, exercises and the last four weeks of logs). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.',
      '"Update with an AI" on a plan\'s page sends nothing by itself. "Send to Gemini" sends the prompt you can read under "The prompt": what you wrote, that plan, your exercises with their types, and the last four weeks of logs. "Copy the prompt" sends nothing, and "Open in Claude" puts the prompt in a claude.ai address. The answer is checked as a draft is, and nothing is saved until you import the days you ticked, as a new version of the plan beside the old one.',
      'A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini\'s changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.',
>>>>>>> REPLACE
```
