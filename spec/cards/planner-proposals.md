# planner proposals.ts

**File:** `src/planner/proposals.ts`
**Tests:** `tests/planner-proposals.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`, `src/planner/lists.ts`, `src/planner/layouts.ts`, `src/planner/query.ts`, `src/planner/viewSettings.ts`, `src/planner/customFields.ts`, `src/planner/proposalShape.ts`

## Purpose
"Let Claude propose a change to settings, layouts or saved searches, which you accept in the app". Planner keeps the person's settings as their own, so Claude cannot change a setting, task layout or saved
search through its copy. It proposes the change instead; the proposal merges in with Claude's copy and changes nothing until the person accepts it.

## Interface
```ts
export const MAX_PROPOSALS: number   // 50
export const MAX_WHY: number         // 500
export const NOT_A_CHANGE: string
export function liveProposals(data: PlannerData): Proposal[]
export function addProposal(data: PlannerData, change: ProposalChange, why: string, id: string, now: Date): PlannerData
export function acceptProposal(data: PlannerData, id: string, now: Date, newId: () => string): PlannerData
export function dismissProposal(data: PlannerData, id: string, now: Date): PlannerData
export function describeProposal(data: PlannerData, proposal: Proposal): string
```

## Rules
- **propose**: `addProposal` adds `{ id, updatedAt: now, why (trimmed, at most MAX_WHY characters), change: cleanChange(change) }` to `proposals`; nothing else in the data changes.
- **check**: it throws a PlannerError reading `NOT_A_CHANGE` when `isChange` refuses the change; one when `MAX_PROPOSALS` are already waiting; and whatever error making the change now would throw (it is tried on the data and the result thrown away), such as `Give the layout a name.`, or a missing layout or search.
- **accept**: `acceptProposal` makes the change the way the person's own controls do: settings through `setExtras`, `setMoveButtons` or `setRepo` and `stampSettings`; a layout through `editLayout` (with `layoutId`) or `addLayout` with a new id then `editLayout` for its fields, and `stampSettings`; a search through `editSearch` (with `searchId`) or `addSearch` with a new id. It then marks the proposal `deleted` with `updatedAt` now. A proposal not waiting leaves the data as it is.
- **dismiss**: `dismissProposal` marks it `deleted` with `updatedAt` now and changes nothing else.
- **describe**: one sentence: `Turn the planning extras on.`, `Turn the Move up and Move down buttons off.`, `Link tasks to the GitHub repository owner/name.` (`Stop linking tasks to a GitHub repository.` when blank), `Add the task layout "X", showing Notes, Due date.` (field labels from `layoutFields`; `no fields`), `Change the task layout "Old" to "New", showing ...` (without ` to ...` when the name stays), `Save the search "X", with 1 condition.` (`no conditions`, `N conditions`), `Change the saved search "Old" to "New", with ...`.
- **by** ("Allow Gemini to alter settings"): `addProposal` takes an optional last `by?: 'gemini'`, stored only when given; `proposedBy(p)` gives `'Gemini'` for those and `'Claude'` otherwise.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** Adds a proposal, checked by trying it, so one that could never be accepted is refused now. Nothing else changes. */
export function addProposal(data: PlannerData, change: ProposalChange, why: string, id: string, now: Date): PlannerData {
=======
/** Who proposed it, as the page names them. */
export function proposedBy(proposal: Proposal): 'Claude' | 'Gemini' {
  return proposal.by === 'gemini' ? 'Gemini' : 'Claude'
}

/** Adds a proposal, checked by trying it, so one that could never be accepted is refused now. Nothing else changes.
 * `by` is `'gemini'` for one Gemini suggested; left out, Claude proposed it. */
export function addProposal(data: PlannerData, change: ProposalChange, why: string, id: string, now: Date, by?: 'gemini'): PlannerData {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const proposal: Proposal = { id, updatedAt: now.toISOString(), why: String(why ?? '').trim().slice(0, MAX_WHY), change: cleanChange(change) }
=======
  const proposal: Proposal = { id, updatedAt: now.toISOString(), why: String(why ?? '').trim().slice(0, MAX_WHY), ...(by === 'gemini' && { by }), change: cleanChange(change) }
>>>>>>> REPLACE
```
