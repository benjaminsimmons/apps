# home Launcher.tsx

**File:** `src/home/Launcher.tsx`
**Tests:** `tests/home-Launcher.test.tsx`
**Depends on:** none

## Purpose
The home page: what these apps are, the list of apps, and how they work, in plain words.

## Interface
```ts
import type { JSX } from 'react'

export interface AppInfo {
  name: string
  description: string
  href: string
}

export const APPS: AppInfo[]

export function Launcher(): JSX.Element
```

## Rules
- **top-bar**: before the `<main>`, a `<header className="topbar">` holding only `<a className="brand" href="#/">` reading `Apps`, the same bar as Planner's (see `spec/design/DESIGN.md`, Layout: app list and Privacy). The component returns the header and the main together in a fragment (`<>…</>`); everything else, the footer included, is inside the `<main>`.
- **apps**: `APPS` is four apps, in this order: name `Planner`, description `To-do lists, My Day, reminders and repeating tasks. Simple enough for everyday jobs; switch on extras for bigger plans.`, href `'#/planner/my-day'`; name `Trip planner`, description `Every booking for a trip in one place, day by day, with a countdown to when you go and a list of what is still to book.`, href `'#/trip'`; name `Menu planner`, description `Your meals and what each one needs, a shopping list sorted by shop and aisle, and a week put in order so food is eaten before its best-before date.`, href `'#/menu'`; and name `Exercise planner`, description `A library of exercises, weekly plans built from them, the sets you do each day, and your progress over time. Comes with a gentle bodyweight plan to start from.`, href `'#/exercise'`.
- **heading**: a `<main id="main" className="page" tabIndex={-1}>` (so dismissing a notice can hand it the keyboard) with `<h1>` reading `Apps` and a `<p>` reading `Free apps that run in your browser and keep your data where you choose. No account, no adverts, and they work offline.`
- **cards**: a `<ul className="app-cards">` with one `<li>` per app: an `<h2>` with a link (text the app's name, `href` its href) and a `<p>` with its description.
- **how**: `<h2>` reading `How these apps work`, then a `<ul>` with exactly these three items: `Your data stays on this device, in a folder you pick, or in your own Google Drive.`, `Each app can be installed on its own, to use like any other app, even offline: press Install at the foot of this page.`, `AI features are optional and use your own Google Gemini key.`
- **footer**: last inside the `<main>` (not after it), a `<footer>` with a link `Privacy` (`href` `'#/privacy'`), then ` · ` and a link `What changed` (`href` `'#/changes'`, #272 (Apps: a change log page, filtered by app or showing all)), then ` · ` and a link `Install` (`href` `'#/install'`, #277 (Apps: polish installing as an app (names, install help, each app installable on its own))), so it sits in the centred page column. The footer's text is exactly `Privacy · What changed · Install`. Write the footer's contents on one line, exactly: `<footer><a href="#/privacy">Privacy</a>{' · '}<a href="#/changes">What changed</a>{' · '}<a href="#/install">Install</a></footer>` (a ` · ` left at the end of a line is dropped by JSX).

## Out of scope
App icons, search.
