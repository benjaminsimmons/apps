# planner bulk.ts

**File:** `src/planner/bulk.ts`
**Tests:** `tests/planner-bulk.test.ts`
**Depends on:** `src/planner/bulkTypes.ts`, `src/planner/bulkPrompt.ts`, `src/planner/bulkParse.ts`, `src/planner/bulkDescribe.ts`, `src/planner/bulkApply.ts`

## Purpose
Bulk changes asked of Gemini in plain words (Planner: bulk changes by asking Gemini, approved before they run):
the request Planner sends, reading Gemini's answer as a list of changes Planner already knows how to make,
each change in plain words for the person to tick, making the ticked ones as one change, and undoing it again.
Gemini can only suggest; nothing changes until the person approves. Pure functions.

## Interface
```ts
export { BULK_UNREADABLE, MAX_BULK, type BulkAction, type BulkUndo } from './bulkTypes.ts'
export { bulkPrompt } from './bulkPrompt.ts'
export { parseBulk } from './bulkParse.ts'
export { describeBulk, startsTicked } from './bulkDescribe.ts'
export { applyBulk, undoBulk } from './bulkApply.ts'
```

## Rules
- **one-place**: this file holds no code of its own; it exports the parts again, so the files that use them import from one place.
- **never-mutates**: no function changes its input.

## Out of scope
Asking Gemini (the page does that with `askGemini`), the screen (`BulkView.tsx`), undoing more than the last bulk change.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Bulk changes with Gemini: every part, from one place. */
export { BULK_UNREADABLE, MAX_BULK, type BulkAction, type BulkUndo } from './bulkTypes.ts'
export { bulkPrompt } from './bulkPrompt.ts'
export { parseBulk } from './bulkParse.ts'
export { describeBulk, startsTicked } from './bulkDescribe.ts'
export { applyBulk, undoBulk } from './bulkApply.ts'
```
