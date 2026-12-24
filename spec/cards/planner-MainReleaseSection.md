# planner MainReleaseSection.tsx

**File:** `src/planner/MainReleaseSection.tsx`
**Tests:** `tests/planner-MainReleaseSection.test.tsx`
**Depends on:** `src/planner/mainRelease.ts`

## Purpose
Release to main on Waiting for you ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): the tasks waiting for main, and one Approve for all of them.

## Interface
```ts
import type { JSX } from 'react'
import type { MainRelease } from './mainRelease.ts'
export interface MainReleaseSectionProps { release: MainRelease, onApprove: () => boolean }
export function MainReleaseSection(props: MainReleaseSectionProps): JSX.Element
```

## Rules
- **queued**: a section labelled by its heading `Release to main (<count of queued>)`, a list with one item per queued title, then a button `Approve the release to main` that calls `onApprove` once.
- **held**: with any held title, no button but `Held: <titles joined by ", "> is|are on the test site for your review. Approve or send it|them back first.`
- **approved**: with nothing held and `approved`, no button but `Approved: the runner releases it to main on its next pass.`
- **empty**: with nothing queued, only `Nothing waits to go to main.`

## Out of scope
Working out the queue (`mainRelease.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Release to main on Waiting for you ("Build queue: work orders approved on the test site are queued for release to main,
 * with one approval for the release"): the tasks waiting for main, and one Approve for all of them. */
import type { JSX } from 'react'
import type { MainRelease } from './mainRelease.ts'

export interface MainReleaseSectionProps {
  release: MainRelease
  onApprove: () => boolean
}

export function MainReleaseSection({ release: { queued, held, approved }, onApprove }: MainReleaseSectionProps): JSX.Element {
  const holding = held.join(', ') + (held.length === 1 ? ' is' : ' are')
  return (
    <section aria-labelledby="waiting-main">
      <h2 id="waiting-main">Release to main ({queued.length})</h2>
      {queued.length === 0 ? <p className="empty">Nothing waits to go to main.</p> : <>
        <ul className="waiting-tasks">{queued.map((t) => <li key={t}>{t}</li>)}</ul>
        {held.length > 0 ? <p>{'Held: ' + holding + ' on the test site for your review. Approve or send ' + (held.length === 1 ? 'it' : 'them') + ' back first.'}</p>
          : approved ? <p>Approved: the runner releases it to main on its next pass.</p>
            : <button type="button" onClick={() => onApprove()}>Approve the release to main</button>}
      </>}
    </section>
  )
}
```
