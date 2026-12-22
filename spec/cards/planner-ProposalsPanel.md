# planner ProposalsPanel.tsx

**File:** `src/planner/ProposalsPanel.tsx`
**Tests:** `tests/planner-ProposalsPanel.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/proposals.ts`

## Purpose
The Settings section listing the changes Claude proposes ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"), each made only when the person presses Accept.

## Interface
```ts
export interface ProposalsPanelProps { data: PlannerData; onAccept: (proposalId: string) => void; onDismiss: (proposalId: string) => void }
export function ProposalsPanel(props: ProposalsPanelProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="proposals-title">` with `<h2 id="proposals-title">` reading `Changes Claude proposes`.
- **empty**: with none waiting, a `<p>` reading `Claude has proposed no changes. When Claude proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.`
- **list**: otherwise a `<ul className="proposals">` with one `<li>` for each waiting proposal: a `<p>` with `describeProposal`, a `<p className="hint">` reading `Claude's reason: ` and the reason when there is one, and a `<div className="choices">` with an `Accept` button (`aria-label` `Accept: ` and the sentence) calling `onAccept(id)` and a `secondary` `Dismiss` button (`aria-label` `Dismiss: ` and the sentence) calling `onDismiss(id)`. No hover-only or drag-only control.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import { describeProposal, liveProposals } from './proposals.ts'

export interface ProposalsPanelProps {
  data: PlannerData
  onAccept: (proposalId: string) => void
  onDismiss: (proposalId: string) => void
}

/** The changes Claude proposes to settings, task layouts and saved searches, each made only when the person presses Accept. */
export function ProposalsPanel(props: ProposalsPanelProps): JSX.Element {
  const proposals = liveProposals(props.data)
  return (
    <section aria-labelledby="proposals-title">
      <h2 id="proposals-title">Changes Claude proposes</h2>
      {proposals.length === 0
        ? <p>Claude has proposed no changes. When Claude proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.</p>
        : (
          <ul className="proposals">
            {proposals.map((p) => {
              const what = describeProposal(props.data, p)
              return (
                <li key={p.id}>
                  <p>{what}</p>
                  {p.why !== '' && <p className="hint">Claude's reason: {p.why}</p>}
                  <div className="choices">
                    <button type="button" aria-label={`Accept: ${what}`} onClick={() => props.onAccept(p.id)}>Accept</button>
                    <button type="button" className="secondary" aria-label={`Dismiss: ${what}`} onClick={() => props.onDismiss(p.id)}>Dismiss</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
    </section>
  )
}
```
