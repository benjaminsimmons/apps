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
- **fixing** ("Planner: Release to main says when a held build is being fixed, with nothing for you to do"): with any fixing title, no button but `Held: <titles> is|are being fixed or checked. Nothing for you to do: it comes|they come back to Work to approve when ready.`, after the held line when there are both.
- **approved**: with nothing held or fixing and `approved`, no button but `Approved: the runner releases it to main on its next pass.`
- **empty**: with nothing queued, only `Nothing waits to go to main.`

## Out of scope
Working out the queue (`mainRelease.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
export function MainReleaseSection({ release: { queued, held, approved }, onApprove }: MainReleaseSectionProps): JSX.Element {
  const holding = held.join(', ') + (held.length === 1 ? ' is' : ' are')
=======
export function MainReleaseSection({ release: { queued, held, fixing, approved }, onApprove }: MainReleaseSectionProps): JSX.Element {
  const are = (titles: string[]) => titles.join(', ') + (titles.length === 1 ? ' is' : ' are')
>>>>>>> REPLACE
<<<<<<< SEARCH
        {held.length > 0 ? <p>{'Held: ' + holding + ' on the test site for your review. Approve or send ' + (held.length === 1 ? 'it' : 'them') + ' back first.'}</p>
=======
        {held.length > 0 && <p>{'Held: ' + are(held) + ' on the test site for your review. Approve or send ' + (held.length === 1 ? 'it' : 'them') + ' back first.'}</p>}
        {fixing.length > 0 && <p>{'Held: ' + are(fixing) + ' being fixed or checked. Nothing for you to do: ' + (fixing.length === 1 ? 'it comes' : 'they come') + ' back to Work to approve when ready.'}</p>}
        {held.length > 0 || fixing.length > 0 ? null
>>>>>>> REPLACE
```
