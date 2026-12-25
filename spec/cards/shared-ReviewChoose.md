# shared ReviewChoose.tsx

**File:** `src/shared/ReviewChoose.tsx`
**Tests:** `tests/shared-ReviewChoose.test.tsx`
**Depends on:** `src/shared/review.ts`

## Purpose
The screen that shows what arrived, from another person or from an AI, before anything is saved: each item in full,
marked new, changed or to be removed, with a tick box; then Import all or Import the ticked ones
(#316 (Apps: send items to someone, and let them choose which to import)). Each app passes its own rows.

## Interface
```ts
import type { JSX } from 'react'
import type { ReviewKind } from './review.ts'

export interface ReviewChooseRow {
  id: string
  kind: ReviewKind
  /** The item's name, such as a meal's name. */
  title: string
  /** The item in full, one line each, such as each ingredient and the recipe's lines. */
  lines: string[]
}

export interface ReviewChooseProps {
  /** Where it came from, such as `3 meals from Ketan.json` or `Gemini's answer`. */
  source: string
  rows: ReviewChooseRow[]
  /** Called with the ids to take in, in row order. */
  onImport: (ids: string[]) => void
  onCancel: () => void
}

export function ReviewChoose(props: ReviewChooseProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="review-title">` with `<h2 id="review-title">` reading `Review before importing`, then a `<p>` reading `From ` + source + `. Tick what you want to keep. Nothing is saved until you import.`
- **kinds**: rows of kind `same` are not shown; instead, when there are any, a `<p>` reading `1 item is the same as yours and is left out.` or `n items are the same as yours and are left out.`
- **row**: each other row, in order, is an `<article className="review-row">` holding a `<label>` with an `<input type="checkbox">` (ticked at first) and the text title + ` (` + mark + `)`, where mark is `new` for `new`, `changes yours` for `changed` and `removes yours` for `removed`; then, when `lines` is not empty, a `<details>` with `<summary>` reading `Show all` and a `<ul>` with one `<li>` per line.
- **nothing**: when no row is left to show, a `<p>` reading `Nothing new here: everything is the same as yours.` and only the `Close` button (rule buttons does not apply).
- **buttons**: after the rows, a `type="button"` button `Import all` that calls `onImport` with every shown row's id; a `type="button"` button `Import ticked` that calls `onImport` with the ticked rows' ids, disabled while none is ticked; and a `type="button"` button `Cancel` with `className="secondary"` that calls `onCancel`.
- **close**: in the nothing case the one button reads `Close`, with `className="secondary"`, and calls `onCancel`.

## Out of scope
Working out the rows (each app uses `reviewItems`), saving (the app does that in `onImport` with `takeChosen`).
