# home ChangeLogPage.tsx

**File:** `src/home/ChangeLogPage.tsx`
**Tests:** `tests/home-ChangeLogPage.test.tsx`
**Depends on:** `src/shared/changelog.ts`, `src/shared/version.ts`

## Purpose
The What changed page (`#/changes`): each release's version number, day and changes in plain words, newest
first, for every app or one picked from a list. The main version lists its own releases; the test version lists
both, each marked. Part of #272 (Apps: a change log page, filtered by app or showing all) and #278 (Apps: proper
version numbers, major.minor per app and for the shared platform).

## Interface
```ts
import type { JSX } from 'react'
import type { Release } from '../shared/changelog.ts'

export interface ChangeLogPageProps {
  /** True in the test version (`EDITION.test`). */
  test: boolean
  releases: Release[]
}

export const CHANGES_MAIN_INTRO = 'What is new in each version of the apps, newest first. The version number is at the foot of every page.'
export const CHANGES_TEST_INTRO = 'What is new in each version, newest first, for both the test version and the main version. The version number is at the foot of every page.'
export const CHANGES_NONE = 'No changes listed for this app yet.'

export function ChangeLogPage(props: ChangeLogPageProps): JSX.Element
```

## Rules
- **top-bar**: the same `<header className="topbar">` with `<a className="brand" href="#/">` reading `Apps` as the Privacy page, then `<main id="main" className="page" tabIndex={-1}>`, in a fragment.
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `What changed`, a `<p>` reading `CHANGES_TEST_INTRO` in the test version or `CHANGES_MAIN_INTRO` in the main one, a link `Back to all apps` (`href` `'#/'`), and a `<div className="field">` with `<label htmlFor="changes-app">` reading `Show changes for` and `<select id="changes-app">` with one option per `CHANGE_FILTERS` value, reading its `CHANGE_FILTER_LABELS` label. `All apps` is chosen at first.
- **releases**: `releasesFor(releases, test, app)` gives the releases shown. Each is a `<section>` with an `<h2>` reading `whenText(time)` + `: ` and then, joined with `, `, `LINE_NAMES[line] + ' ' + version` for each line in `LINES` order that has a version in the release and a change shown, for example `Sun 13 Dec 2026 at 9:00 am: Exercise planner 1.2.0`; then a `<p className="hint">` reading `Build ` + build, with `Test version · ` or `Main version · ` before it in the test version only; then a `<ul>` with one `<li>` per change.
- **labels**: while `All apps` is chosen, a change for one app starts with its `LINE_NAMES` name and `: `, for example `Menu planner: Suggest meals…`; a change for `platform` has no label. With one app chosen, no change has a label.
- **none**: when no release is left, a `<p className="empty">` reading `CHANGES_NONE`.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import { CHANGE_FILTER_LABELS, CHANGE_FILTERS, LINE_NAMES, LINES, releasesFor, type ChangeFilter, type Release } from '../shared/changelog.ts'
import { whenText } from '../shared/version.ts'

export interface ChangeLogPageProps {
  /** True in the test version (`EDITION.test`). */
  test: boolean
  releases: Release[]
}

export const CHANGES_MAIN_INTRO = 'What is new in each version of the apps, newest first. The version number is at the foot of every page.'
export const CHANGES_TEST_INTRO = 'What is new in each version, newest first, for both the test version and the main version. The version number is at the foot of every page.'
export const CHANGES_NONE = 'No changes listed for this app yet.'

export function ChangeLogPage(props: ChangeLogPageProps): JSX.Element {
  const [app, setApp] = useState<ChangeFilter>('all')
  const shown = releasesFor(props.releases, props.test, app)
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">What changed</h1>
          <p>{props.test ? CHANGES_TEST_INTRO : CHANGES_MAIN_INTRO}</p>
          <p>
            <a href="#/">Back to all apps</a>
          </p>
          <div className="field">
            <label htmlFor="changes-app">Show changes for</label>
            <select id="changes-app" value={app} onChange={(e) => setApp(e.target.value as ChangeFilter)}>
              {CHANGE_FILTERS.map((a) => (
                <option key={a} value={a}>{CHANGE_FILTER_LABELS[a]}</option>
              ))}
            </select>
          </div>
        </section>
        {shown.length === 0 ? (
          <p className="empty">{CHANGES_NONE}</p>
        ) : (
          shown.map((r) => (
            <section key={r.edition + '-' + r.build}>
              <h2>{whenText(r.time) + ': ' + LINES.filter((l) => r.versions[l] !== undefined && r.changes.some((c) => c.app === l)).map((l) => LINE_NAMES[l] + ' ' + r.versions[l]).join(', ')}</h2>
              <p className="hint">{(props.test ? (r.edition === 'test' ? 'Test version · ' : 'Main version · ') : '') + 'Build ' + r.build}</p>
              <ul>
                {r.changes.map((c, i) => (
                  <li key={i}>{(app === 'all' && c.app !== 'platform' ? LINE_NAMES[c.app] + ': ' : '') + c.text}</li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  )
}
```

## Out of scope
Reading and checking the file (`src/shared/changelog.ts`); the link to this page (the app list's footer and the version line).
