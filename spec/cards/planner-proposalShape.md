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
- **by** ("Allow Gemini to alter settings"): `readProposal` keeps `by: 'gemini'` when the record has it, and drops any other `by`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  return { id: r.id, updatedAt: r.updatedAt, ...(r.deleted === true && { deleted: true }), why: isText(r.why) ? r.why : '', change: cleanChange(r.change) }
=======
  return { id: r.id, updatedAt: r.updatedAt, ...(r.deleted === true && { deleted: true }), why: isText(r.why) ? r.why : '', ...(r.by === 'gemini' && { by: 'gemini' as const }), change: cleanChange(r.change) }
>>>>>>> REPLACE
```
