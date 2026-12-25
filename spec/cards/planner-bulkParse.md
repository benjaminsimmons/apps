# planner bulkParse.ts

**File:** `src/planner/bulkParse.ts`
**Tests:** `tests/planner-bulkParse.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/lists.ts`, `src/planner/bulkReadOne.ts`

## Purpose
Reads Gemini's answer as a list of bulk changes.

## Interface
```ts
export function parseBulk(text: string, data: PlannerData): BulkAction[]
```

## Rules
- **parse-json**: `parseBulk` reads the text from its first `[` to its last `]` (so a code fence or words around it do not matter) with `JSON.parse`. When there is no `[`, the text is not JSON, or it is not an array, it throws `PlannerError(BULK_UNREADABLE)`.
- **keep**: it keeps, in order, every entry `readBulkAction` does not give null for, and at most `MAX_BULK` of them. An entry that is not an object is left out.

## Out of scope
Checking one entry, which is in `bulkReadOne.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'
import { BULK_UNREADABLE, MAX_BULK, type BulkAction } from './bulkTypes.ts'
import { PlannerError } from './lists.ts'
import { readBulkAction } from './bulkReadOne.ts'

export function parseBulk(text: string, data: PlannerData): BulkAction[] {
  const first = text.indexOf('[')
  const last = text.lastIndexOf(']')
  if (first === -1 || last === -1 || first >= last) {
    throw new PlannerError(BULK_UNREADABLE)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text.slice(first, last + 1))
  } catch {
    throw new PlannerError(BULK_UNREADABLE)
  }

  if (!Array.isArray(parsed)) {
    throw new PlannerError(BULK_UNREADABLE)
  }

  const actions: BulkAction[] = []
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue

    const obj = item as Record<string, unknown>

    const action = readBulkAction(obj, data)
    if (action) {
      actions.push(action)
      if (actions.length >= MAX_BULK) break
    }
  }

  return actions
}
```
