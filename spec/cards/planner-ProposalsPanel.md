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
- **heading**: a `<section aria-labelledby="proposals-title">` with `<h2 id="proposals-title">` reading `Proposed changes` ("Allow Gemini to alter settings").
- **empty**: with none waiting, a `<p>` reading `No changes are proposed. When Claude or Gemini proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.`
- **list**: otherwise a `<ul className="proposals">` with one `<li>` for each waiting proposal: a `<p>` with `describeProposal`, a `<p className="hint">` reading `Proposed by ` and `proposedBy(p)` (`Claude` or `Gemini`, from `proposals.ts`) and `.`, then, when there is a reason, ` <who>'s reason: ` and the reason, and a `<div className="choices">` with an `Accept` button (`aria-label` `Accept: ` and the sentence) calling `onAccept(id)` and a `secondary` `Dismiss` button (`aria-label` `Dismiss: ` and the sentence) calling `onDismiss(id)`. No hover-only or drag-only control.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { describeProposal, liveProposals } from './proposals.ts'
=======
import { describeProposal, liveProposals, proposedBy } from './proposals.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The changes Claude proposes to settings, task layouts and saved searches, each made only when the person presses Accept. */
=======
/** The changes Claude or Gemini proposes to settings, task layouts and saved searches, each made only when the person presses Accept. */
>>>>>>> REPLACE
<<<<<<< SEARCH
      <h2 id="proposals-title">Changes Claude proposes</h2>
=======
      <h2 id="proposals-title">Proposed changes</h2>
>>>>>>> REPLACE
<<<<<<< SEARCH
        ? <p>Claude has proposed no changes. When Claude proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.</p>
=======
        ? <p>No changes are proposed. When Claude or Gemini proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
              const what = describeProposal(props.data, p)
              return (
=======
              const what = describeProposal(props.data, p)
              const who = proposedBy(p)
              return (
>>>>>>> REPLACE
<<<<<<< SEARCH
                  {p.why !== '' && <p className="hint">Claude's reason: {p.why}</p>}
=======
                  <p className="hint">Proposed by {who}.{p.why !== '' && ` ${who}'s reason: ${p.why}`}</p>
>>>>>>> REPLACE
```
