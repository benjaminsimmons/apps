# home ChangeLogPage.tsx

**File:** `src/home/ChangeLogPage.tsx`
**Tests:** `tests/home-ChangeLogPage.test.tsx`
**Depends on:** `src/shared/changelog.ts`

## Purpose
The What changed page (`#/changes`): each release's version number, day and changes in plain words, newest
first, for every app or one picked from a list. The main version lists its own releases; the test version lists
both, each marked. Part of #272 (Apps: a change log page, filtered by app or showing all).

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
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `What changed`, a `<p>` reading `CHANGES_TEST_INTRO` in the test version or `CHANGES_MAIN_INTRO` in the main one, a link `Back to all apps` (`href` `'#/'`), and a `<div className="field">` with `<label htmlFor="changes-app">` reading `Show changes for` and `<select id="changes-app">` with one option per `CHANGE_APPS` value, reading its `CHANGE_APP_LABELS` label. `All apps` is chosen at first.
- **releases**: `releasesFor(releases, test, app)` gives the releases shown. Each is a `<section>` with an `<h2>` reading `Version ` + version + `, ` + `releaseDay(date)`; in the test version only, a `<p className="hint">` reading `Test version` or `Main version`; then a `<ul>` with one `<li>` per change.
- **labels**: while `All apps` is chosen, a change for one app starts with its label and `: `, for example `Menu planner: Suggest meals…`; a change for `all` has no label. With one app chosen, no change has a label.
- **none**: when no release is left, a `<p className="empty">` reading `CHANGES_NONE`.

## Shape
The whole file, exactly:
```tsx
import { useState, type JSX } from 'react'
import { CHANGE_APP_LABELS, CHANGE_APPS, releaseDay, releasesFor, type ChangeApp, type Release } from '../shared/changelog.ts'

export interface ChangeLogPageProps {
  /** True in the test version (`EDITION.test`). */
  test: boolean
  releases: Release[]
}

export const CHANGES_MAIN_INTRO = 'What is new in each version of the apps, newest first. The version number is at the foot of every page.'
export const CHANGES_TEST_INTRO = 'What is new in each version, newest first, for both the test version and the main version. The version number is at the foot of every page.'
export const CHANGES_NONE = 'No changes listed for this app yet.'

export function ChangeLogPage(props: ChangeLogPageProps): JSX.Element {
  const [app, setApp] = useState<ChangeApp>('all')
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
            <select id="changes-app" value={app} onChange={(e) => setApp(e.target.value as ChangeApp)}>
              {CHANGE_APPS.map((a) => (
                <option key={a} value={a}>{CHANGE_APP_LABELS[a]}</option>
              ))}
            </select>
          </div>
        </section>
        {shown.length === 0 ? (
          <p className="empty">{CHANGES_NONE}</p>
        ) : (
          shown.map((r) => (
            <section key={r.edition + '-' + r.version}>
              <h2>{'Version ' + r.version + ', ' + releaseDay(r.date)}</h2>
              {props.test && <p className="hint">{r.edition === 'test' ? 'Test version' : 'Main version'}</p>}
              <ul>
                {r.changes.map((c, i) => (
                  <li key={i}>{(app === 'all' && c.app !== 'all' ? CHANGE_APP_LABELS[c.app] + ': ' : '') + c.text}</li>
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
