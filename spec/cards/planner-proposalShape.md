# planner proposalShape.ts

**File:** `src/planner/proposalShape.ts`
**Tests:** `tests/planner-proposalShape.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
The shape of one of Claude's proposals ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"), checked when a file is read and when Claude's tool makes one.
Kept apart from `proposals.ts` so `transfer.ts` can read proposals without importing the code that makes them.

## Interface
```ts
export function isChange(v: unknown): v is ProposalChange
export function cleanChange(c: ProposalChange): ProposalChange
export function readProposal(r: unknown): Proposal | null
```

## Rules
- **shape**: `isChange` is true for a `setting` change (`extras` or `moveButtons` with a boolean value, `repo` with a text value), a `layout` change (text `name`, a list of text `fields`, an optional text `layoutId`), or a `search` change (text `name`, `done` of `open`, `done` or `all`, `groups` a list of lists of conditions each with text `id` and `field`, optional `show` of `list` or `grid`, optional `layoutId` text or null, optional text `searchId`). Anything else is false.
- **clean**: `cleanChange` keeps only the parts its kind has, copying lists so the result shares nothing with the input.
- **read**: `readProposal` gives `{ id, updatedAt, deleted (only when true), why (text, else ''), change }` for a record with text `id` and `updatedAt` and a change `isChange` accepts, else null.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Condition, LayoutField, Proposal, ProposalChange } from './types.ts'

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isCondition = (c: unknown): c is Condition => isRaw(c) && isText(c.id) && isText(c.field)
const isGroups = (g: unknown): g is Condition[][] => Array.isArray(g) && g.every((group) => Array.isArray(group) && group.every(isCondition))

/** True when `v` has the shape of a proposed change: a setting with a value of the right type, a layout, or a saved search. */
export function isChange(v: unknown): v is ProposalChange {
  if (!isRaw(v)) return false
  switch (v.kind) {
    case 'setting':
      return ((v.setting === 'extras' || v.setting === 'moveButtons') && typeof v.value === 'boolean') || (v.setting === 'repo' && isText(v.value))
    case 'layout':
      return isText(v.name) && Array.isArray(v.fields) && v.fields.every(isText) && (v.layoutId === undefined || isText(v.layoutId))
    case 'search':
      return isText(v.name) && (v.done === 'open' || v.done === 'done' || v.done === 'all') && isGroups(v.groups)
        && (v.show === undefined || v.show === 'list' || v.show === 'grid')
        && (v.layoutId === undefined || v.layoutId === null || isText(v.layoutId)) && (v.searchId === undefined || isText(v.searchId))
    default:
      return false
  }
}

/** The change with only the parts its kind has, so nothing else is carried into the file. */
export function cleanChange(c: ProposalChange): ProposalChange {
  if (c.kind === 'setting') return c.setting === 'repo' ? { kind: 'setting', setting: 'repo', value: c.value } : { kind: 'setting', setting: c.setting, value: c.value }
  if (c.kind === 'layout') return { kind: 'layout', name: c.name, fields: [...c.fields] as LayoutField[], ...(c.layoutId !== undefined && { layoutId: c.layoutId }) }
  return {
    kind: 'search', name: c.name, done: c.done, groups: c.groups.map((g) => g.map((x) => ({ ...x }))),
    ...(c.show !== undefined && { show: c.show }), ...(c.layoutId !== undefined && { layoutId: c.layoutId }), ...(c.searchId !== undefined && { searchId: c.searchId }),
  }
}

/** A proposal read from a file, or null when it is not one. */
export function readProposal(r: unknown): Proposal | null {
  if (!isRaw(r) || !isText(r.id) || !isText(r.updatedAt) || !isChange(r.change)) return null
  return { id: r.id, updatedAt: r.updatedAt, ...(r.deleted === true && { deleted: true }), why: isText(r.why) ? r.why : '', change: cleanChange(r.change) }
}
```
