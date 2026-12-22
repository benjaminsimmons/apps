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

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData, Proposal, ProposalChange } from './types.ts'
import { live } from '../shared/records.ts'
import { PlannerError } from './lists.ts'
import { addLayout, editLayout, layoutFields, layouts } from './layouts.ts'
import { addSearch, editSearch, liveSearches } from './query.ts'
import { setExtras, setMoveButtons, setRepo, stampSettings } from './viewSettings.ts'
import { liveFields } from './customFields.ts'
import { cleanChange, isChange } from './proposalShape.ts'

/** The most proposals waiting at once, and the longest reason kept. */
export const MAX_PROPOSALS = 50
export const MAX_WHY = 500
export const NOT_A_CHANGE = 'Claude can propose a change to a setting, a task layout or a saved search only.'

export function liveProposals(data: PlannerData): Proposal[] {
  return live(data.proposals ?? [])
}

/** `data` with the change made, as the person's own Settings or search would make it. Throws a PlannerError when it cannot be made. */
function applyChange(data: PlannerData, c: ProposalChange, now: Date, newId: () => string): PlannerData {
  if (c.kind === 'setting') {
    const next = c.setting === 'repo' ? setRepo(data, c.value) : c.setting === 'extras' ? setExtras(data, c.value) : setMoveButtons(data, c.value)
    return stampSettings(data, next, now)
  }
  if (c.kind === 'layout') {
    if (c.layoutId !== undefined) {
      if (!layouts(data).some((l) => l.id === c.layoutId)) throw new PlannerError('That task layout is no longer there.')
      return stampSettings(data, editLayout(data, c.layoutId, { name: c.name, fields: c.fields }), now)
    }
    const id = newId()
    return stampSettings(data, editLayout(addLayout(data, c.name, id), id, { fields: c.fields }), now)
  }
  const search = { name: c.name, done: c.done, groups: c.groups, ...(c.show !== undefined && { show: c.show }), ...(c.layoutId !== undefined && { layoutId: c.layoutId }) }
  if (c.searchId === undefined) return addSearch(data, search, newId(), now)
  if (!liveSearches(data).some((s) => s.id === c.searchId)) throw new PlannerError('That saved search is no longer there.')
  return editSearch(data, c.searchId, search, now)
}

/** Adds a proposal, checked by trying it, so one that could never be accepted is refused now. Nothing else changes. */
export function addProposal(data: PlannerData, change: ProposalChange, why: string, id: string, now: Date): PlannerData {
  if (!isChange(change)) throw new PlannerError(NOT_A_CHANGE)
  if (liveProposals(data).length >= MAX_PROPOSALS) throw new PlannerError(`At most ${MAX_PROPOSALS} proposals can wait at once. Ask the person to accept or dismiss some first.`)
  applyChange(data, change, now, () => 'trial')
  const proposal: Proposal = { id, updatedAt: now.toISOString(), why: String(why ?? '').trim().slice(0, MAX_WHY), change: cleanChange(change) }
  return { ...data, proposals: [...(data.proposals ?? []), proposal] }
}

function close(data: PlannerData, id: string, now: Date): PlannerData {
  return { ...data, proposals: data.proposals?.map((p) => (p.id === id ? { ...p, deleted: true, updatedAt: now.toISOString() } : p)) }
}

/** Makes the proposed change and closes the proposal. The same data when it is not waiting. */
export function acceptProposal(data: PlannerData, id: string, now: Date, newId: () => string): PlannerData {
  const proposal = liveProposals(data).find((p) => p.id === id)
  if (proposal === undefined) return data
  return close(applyChange(data, proposal.change, now, newId), id, now)
}

/** Closes the proposal without making it. The same data when it is not waiting. */
export function dismissProposal(data: PlannerData, id: string, now: Date): PlannerData {
  return liveProposals(data).some((p) => p.id === id) ? close(data, id, now) : data
}

/** The proposal as one plain sentence, such as `Turn the planning extras on.` */
export function describeProposal(data: PlannerData, proposal: Proposal): string {
  const c = proposal.change
  if (c.kind === 'setting') {
    if (c.setting === 'repo') return c.value.trim() === '' ? 'Stop linking tasks to a GitHub repository.' : `Link tasks to the GitHub repository ${c.value.trim()}.`
    return `Turn the ${c.setting === 'extras' ? 'planning extras' : 'Move up and Move down buttons'} ${c.value ? 'on' : 'off'}.`
  }
  if (c.kind === 'layout') {
    const labels = new Map(layoutFields(liveFields(data)).map((f) => [f.field as string, f.label]))
    const shown = c.fields.length === 0 ? 'no fields' : c.fields.map((f) => labels.get(f) ?? f).join(', ')
    const old = layouts(data).find((l) => l.id === c.layoutId)
    if (old === undefined) return `Add the task layout "${c.name}", showing ${shown}.`
    return `Change the task layout "${old.name}"${old.name === c.name ? '' : ` to "${c.name}"`}, showing ${shown}.`
  }
  const count = c.groups.reduce((sum, g) => sum + g.length, 0)
  const conditions = count === 0 ? 'no conditions' : `${count} condition${count === 1 ? '' : 's'}`
  const old = liveSearches(data).find((s) => s.id === c.searchId)
  if (old === undefined) return `Save the search "${c.name}", with ${conditions}.`
  return `Change the saved search "${old.name}"${old.name === c.name ? '' : ` to "${c.name}"`}, with ${conditions}.`
}
```
