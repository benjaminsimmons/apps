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
- **sections**: `HOW_SECTIONS` is, in order: `Where your tasks are kept`, `What needs the internet`, `Who can see your tasks`, `Keeping a phone and a computer in step`, `Reminders`, `The AI helper`, `Working with Claude`. Each is an `<h2>` followed by its paragraphs.
- **content**: the text is exactly this, in `HOW` (an array of `{ heading: string; paragraphs: string[] }`, not exported), and the page renders each section as an `<h2>` followed by one `<p>` per paragraph. `HOW_SECTIONS` is `HOW.map((s) => s.heading)`.
  Where your tasks are kept:
    - In this browser on this device, unless you choose a folder or Google Drive in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs to your other computers. There is no Planner server and no account. In Google Drive, Planner's file is named with your Google address, such as you@gmail.com-planner.json. Files you attach to tasks go in a folder called Planner attachments, in your Google Drive or in the folder you chose, with one folder for each task.
    - The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just Planner.
    - Google Drive asks you to sign in again from time to time. When it does, press "Reconnect Google Drive"; until then your changes are not saved there.
  What needs the internet:
    - Only opening Planner for the first time, Google Drive if you choose it (attaching and opening files there included), and the AI helper. Everything else works offline, with no setting up first.
  Who can see your tasks:
    - Only you, and anyone who can use your device, your synced folder or your Google account. The people who make Planner never see them.
    - If you press "Let Claude edit" in Settings, Planner makes a second file beside yours, ending planner-claude.json, for Claude's changes. Claude only reads your file. Planner merges Claude's copy into yours, the most recent change winning. A change always counts as later than the one it changes, even if a device's clock was ahead when that one was saved. Claude cannot change your settings, task layouts or saved searches through its copy: it can only propose a change, kept in that copy, which Planner shows in Settings under "Changes Claude proposes" and makes only when you press Accept. To stop it, delete that file.
  Keeping a phone and a computer in step:
    - Your phone and your computers can share Google Drive, and two computers can also share a synced folder. When both changed the same task, the most recent change is kept. Each setting and each task layout is kept the same way. If you delete a list on one and change a task in it on the other, the list comes back with that task.
    - While Planner is open it looks at the saved file again every minute and when you come back to the page, so a change made on another device, or by Claude, shows without reloading. Press Refresh at the top to look straight away.
    - A backup from "Import and export" is a spare copy you can restore on any device.
  Reminders:
    - Planner makes a calendar file, and your own calendar app shows the alert.
  The AI helper:
    - It is optional and uses your own Gemini key from Google. Only when you press "Suggest steps with Gemini" does Planner send Google that task: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps. If you tick "Use the whole list", the names and steps of the other tasks still to do in that list are sent too.
    - Only when you press "Write notes and steps with Gemini" in a task's details does Planner send Google that same task, to write notes and steps from its name. What Gemini writes is shown first and is added only if you press "Add these notes and steps".
    - Only when you press "Draft a spec card with Gemini" does Planner send Google that same task, to draft a spec card; it is added to the notes only if you press "Add to the notes".
    - On the "Change in bulk" page, only when you press "Ask Gemini" does Planner send Google your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields. Attachment folders are never sent. Gemini only suggests: nothing changes until you tick the changes and press "Make these changes", and one Undo reverses them.
    - The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive. When you save it you can untick "Keep the key after this visit": it is then used only until you close or reload the page, and kept in neither place. Every request and its answer are listed, with token counts and an estimated cost, on the AI usage page linked at the foot of every page; that list stays in this browser.
  Working with Claude:
    - Claude can use Planner's screens in your browser when you ask it to. It has no other way in.
    - Anything Claude adds to a task that Planner does not use is kept.
- **no-setup-words**: the page never says `set up your preferences`, and never says Planner saves to Google Drive unless you choose it.
- **plain-words**: the page never uses these words: `JSON`, `API`, `OAuth`, `localStorage`, `PWA`.
- **custom-fields**: custom fields are kept in step like settings, and are never sent to Google; the test of the code holds the text.

## Out of scope
Links, diagrams.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your tasks are kept',
    paragraphs: [
      "In this browser on this device, unless you choose a folder or Google Drive in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs to your other computers. There is no Planner server and no account. In Google Drive, Planner's file is named with your Google address, such as you@gmail.com-planner.json. Files you attach to tasks go in a folder called Planner attachments, in your Google Drive or in the folder you chose, with one folder for each task.",
      "The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just Planner.",
      "Google Drive asks you to sign in again from time to time. When it does, press \"Reconnect Google Drive\"; until then your changes are not saved there."
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      "Only opening Planner for the first time, Google Drive if you choose it (attaching and opening files there included), and the AI helper. Everything else works offline, with no setting up first."
    ]
  },
  {
    heading: 'Who can see your tasks',
    paragraphs: [
      "Only you, and anyone who can use your device, your synced folder or your Google account. The people who make Planner never see them.",
      "If you press \"Let Claude edit\" in Settings, Planner makes a second file beside yours, ending planner-claude.json, for Claude's changes. Claude only reads your file. Planner merges Claude's copy into yours, the most recent change winning. A change always counts as later than the one it changes, even if a device's clock was ahead when that one was saved. Claude cannot change your settings, task layouts or saved searches through its copy: it can only propose a change, kept in that copy, which Planner shows in Settings under \"Changes Claude proposes\" and makes only when you press Accept. To stop it, delete that file."
    ]
  },
  {
    heading: 'Keeping a phone and a computer in step',
    paragraphs: [
      "Your phone and your computers can share Google Drive, and two computers can also share a synced folder. When both changed the same task, the most recent change is kept. Each setting, task layout and custom field is kept the same way. If you delete a list on one and change a task in it on the other, the list comes back with that task.",
      "While Planner is open it looks at the saved file again every minute and when you come back to the page, so a change made on another device, or by Claude, shows without reloading. Press Refresh at the top to look straight away.",
      "A backup from \"Import and export\" is a spare copy you can restore on any device."
    ]
  },
  {
    heading: 'Reminders',
    paragraphs: [
      "Planner makes a calendar file, and your own calendar app shows the alert."
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      "It is optional and uses your own Gemini key from Google. Only when you press \"Suggest steps with Gemini\" does Planner send Google that task: its name, list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. If you tick \"Use the whole list\", the names and steps of the other tasks still to do in that list are sent too. \"Suggest steps\" never sends what is in your custom fields.",
      "Only when you press \"Write notes and steps with Gemini\" in a task's details does Planner send Google that same task, to write notes and steps from its name. What Gemini writes is shown first and is added only if you press \"Add these notes and steps\".",
      "Only when you press \"Draft a spec card with Gemini\" does Planner send Google that same task, to draft a spec card; it is added to the notes only if you press \"Add to the notes\".",
      "On the \"Change in bulk\" page, only when you press \"Ask Gemini\" does Planner send Google your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields. Attachment folders are never sent. Gemini only suggests: nothing changes until you tick the changes and press \"Make these changes\", and one Undo reverses them.",
      "The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive. When you save it you can untick \"Keep the key after this visit\": it is then used only until you close or reload the page, and kept in neither place. Every request and its answer are listed, with token counts and an estimated cost, on the AI usage page linked at the foot of every page; that list stays in this browser."
    ]
  },
  {
    heading: 'Working with Claude',
    paragraphs: [
      "Claude can use Planner's screens in your browser when you ask it to. It has no other way in.",
      "Anything Claude adds to a task that Planner does not use is kept."
    ]
  }
]

export const HOW_SECTIONS = HOW.map((s) => s.heading)

export function HowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Planner works</h1>
      {HOW.map((section) => (
        <div key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      ))}
    </section>
  )
}
```
