# home PrivacyPage.tsx

**File:** `src/home/PrivacyPage.tsx`
**Tests:** `tests/home-PrivacyPage.test.tsx`
**Depends on:** none

## Purpose
The privacy page for every app here, in plain words.

## Interface
```ts
import type { JSX } from 'react'

export function PrivacyPage(): JSX.Element
```

## Rules
- **top-bar**: before the `<main>`, a `<header className="topbar">` holding only `<a className="brand" href="#/">` reading `Apps`, the same bar as Planner's (see `spec/design/DESIGN.md`, Layout: app list and Privacy). The component returns the header and the main together in a fragment (`<>…</>`).
- **heading**: a `<main id="main" className="page" tabIndex={-1}>` (so dismissing a notice can hand it the keyboard) holding a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Privacy`, and a link `Back to all apps` with `href` `'#/'`.
- **sections**: `<h2>`s, in order, each followed by one or two `<p>`s saying in plain words: `What we collect` (nothing: there are no accounts, no tracking and no advertising); `Where your data is` (in your browser, a folder you choose, or your own Google Drive; we cannot see it); `Google` (if you use Google Drive or a Gemini key, Google's own privacy terms apply to what is sent to Google); `Claude` (if you ask Claude to use the apps, Anthropic's terms apply to what Claude reads); `Removing your data` (clear this site's data in your browser settings, and delete the Planner file from your folder or Drive).
- **no-trackers**: the page contains no `<img>`, `<script>` or `<iframe>`.

## Out of scope
Cookie banners (there are no cookies).
