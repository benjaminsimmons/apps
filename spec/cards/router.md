# router.ts

**File:** `src/shared/router.ts`
**Tests:** `tests/router.test.ts`
**Depends on:** none

## Purpose
Every screen in every app has its own web address after the `#`, so a person or an AI assistant can
open exactly that screen from a link. This file reads and writes those addresses.

## Interface
```ts
export interface Route {
  /** The app, for example `planner`; empty for the home screen. */
  app: string
  /** The screen inside the app, for example `my-day`; empty for the app's first screen. */
  view: string
  /** An item on that screen, for example a list's id; null when there is none. */
  id: string | null
  params: Record<string, string>
}

export function parseHash(hash: string): Route
export function routeHash(route: { app: string; view?: string; id?: string | null; params?: Record<string, string> }): string
```

## Rules
- **home**: `parseHash('')`, `parseHash('#')` and `parseHash('#/')` each give `{ app: '', view: '', id: null, params: {} }`.
- **app-only**: `parseHash('#/planner')` gives app `'planner'`, view `''`, id `null`.
- **view**: `parseHash('#/planner/my-day')` gives view `'my-day'` and id `null`.
- **id**: `parseHash('#/planner/list/abc%20d')` gives view `'list'` and id `'abc d'` (decoded with `decodeURIComponent`).
- **params**: the part after `?` is read with `URLSearchParams`. Example: `parseHash('#/planner/my-day?q=milk&x=1')` gives params `{ q: 'milk', x: '1' }`.
- **build**: `routeHash({ app: 'planner', view: 'list', id: 'abc d' })` is `'#/planner/list/abc%20d'`; `routeHash({ app: 'planner' })` is `'#/planner'`; `routeHash({ app: '' })` is `'#/'`. A view is only added when not empty, an id only when not null or empty, and params only when there is at least one, as `'?'` plus `new URLSearchParams(params).toString()`.
- **round-trip**: `parseHash(routeHash(r))` gives back `r` for any route with app and view made of letters, digits and dashes.

## Out of scope
Listening for address changes (the app does that), browser history.
