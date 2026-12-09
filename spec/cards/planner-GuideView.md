# planner GuideView.tsx

**File:** `src/planner/GuideView.tsx`
**Tests:** `tests/planner-GuideView.test.tsx`
**Depends on:** none

## Purpose
The Planner user guide, inside the app. Written for someone who is not technical and has used a to-do app
such as Microsoft To Do, or just paper lists. Short sentences, everyday words, no jargon.

## Interface
```ts
import type { JSX } from 'react'

export const GUIDE_SECTIONS: string[]

export function GuideView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Planner user guide` and a `<p>` reading `Planner keeps your to-do lists on your phone or computer. It is free, needs no account, and works without the internet.`
- **sections**: `GUIDE_SECTIONS` is, in order: `Getting started`, `My Day`, `Important and Planned`, `Lists`, `Steps, due dates and notes`, `Reminders`, `Repeating tasks`, `Moving from Microsoft To Do`, `Backups and other devices`, `Planning extras`, `Using Planner with Claude`. Each is an `<h2>` followed by one to three `<p>`s, or a `<p>` and a short `<ul>`.
- **content**: each section explains, in its own words, at least this:
  Getting started: open Planner, type in the `Add a task` box and press Enter; tick the circle when it is done; add Planner to your home screen (on iPhone: Share, then Add to Home Screen) so it works like an app. Each person uses their own phone or computer and has their own lists.
  My Day: a fresh list for today; add a task to it with `Add to My Day` in the task's details; it empties itself each new day, and the tasks stay in their lists.
  Important and Planned: the star marks a task important; Planned shows every task with a due date, soonest first.
  Lists: make a list with `New list`; rename or delete it from `List options` under its name.
  Steps, due dates and notes: tap a task's name to open its details, then add steps, a due date, notes, or move it to another list, and press `Save changes`.
  Reminders: set a reminder time and press `Save changes`, then `Download reminder`; open the file it saves to add it to your phone's calendar, which will alert you. Planner cannot send alerts by itself.
  Repeating tasks: choose how often in `Repeat`; when you tick it off, the next one appears with the next due date.
  Moving from Microsoft To Do: Planner cannot open Microsoft To Do itself; use `Ask Claude to import from Microsoft To Do` on the `Import and export` page, or copy your tasks into the `Tasks to import` box, one per line.
  Backups and other devices: `Download backup` regularly; `Settings` lets you save to a folder or Google Drive so a phone and a computer share the same lists; changes from both are merged.
  Planning extras: switch on `Show areas, priorities and Focus plans` in `Settings`; areas group lists (such as Home and Work); a Focus plan is a goal with an end date and the tasks for it.
  Using Planner with Claude: Claude in Chrome can use Planner's screens for you, for example to add tasks it finds in your email; the `For AI assistants` page tells it how. Claude only does what you ask, through the same buttons you use.
- **plain-words**: the page never uses these words: `JSON`, `CSV`, `API`, `OAuth`, `localStorage`, `PWA`, `sync`.

## Out of scope
Screenshots, links to other sites.
