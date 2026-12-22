# planner editTimes.ts

**File:** `src/planner/editTimes.ts`
**Tests:** `tests/planner-editTimes.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
"Planner: a record dated later than today always wins a merge". Planner merges copies by "newest `updatedAt` wins".
A record saved on a device whose clock was ahead is dated in the future, so a real edit made later, stamped with the
true time, lost every merge until the clock caught up. The rule chosen: an edit always beats the version it changed.

## Interface
```ts
export function afterEdit(before: PlannerData, after: PlannerData, now: Date): PlannerData
```

## Rules
- **ahead**: a task, list, area, Focus plan, custom field or saved search in `after` whose `updatedAt` is `now.toISOString()`, and whose record with the same id in `before` is dated later than that, gets `updatedAt` one millisecond after its old time.
- **normal**: every other record keeps its time, so edits to records dated in the past are unchanged.
- **restore**: a time the change set to anything other than `now` (a restored backup) is left alone.
- **merge**: so the edit wins a merge, both ways round, against a copy still holding the old version (Claude's copy, another device).
- **kept**: when nothing was dated ahead, `after` itself is returned, the same object (bulk undo keeps it); when `after` is `before`, it is returned.
- The merge itself is unchanged, so every device still merges two copies the same way whatever its clock says.
- **proposals**: proposals are kept ahead the same way, so accepting or dismissing one dated ahead still wins.

## Out of scope
Settings (merged separately), the other apps (Exercise, Menu, Trip have the same merge).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { PlannerData } from './types.ts'

type Rec = { id: string; updatedAt: string }

/** One millisecond after `time`, as an ISO 8601 time. */
function justAfter(time: string): string {
  return new Date(Date.parse(time) + 1).toISOString()
}

/** The records of `after`, each one the change stamped `now` but that was dated later than now given one millisecond after its old time. */
function keepAhead<T extends Rec>(before: T[] | undefined, after: T[] | undefined, now: string): T[] | undefined {
  if (after === undefined || before === undefined) return after
  const old = new Map(before.map((r) => [r.id, r.updatedAt]))
  let changed = false
  const kept = after.map((r) => {
    const was = old.get(r.id)
    if (was === undefined || r.updatedAt !== now || was <= now) return r
    changed = true
    return { ...r, updatedAt: justAfter(was) }
  })
  return changed ? kept : after
}

/**
 * An edit always beats the version it changed: a record dated later than now (saved on a device whose clock
 * was ahead) that a change stamps `now` is dated one millisecond after its old time instead, so the edit wins
 * every merge, "newest wins", against copies still holding the old version. Times the change set to anything
 * but `now` (a restored backup) are left alone.
 */
export function afterEdit(before: PlannerData, after: PlannerData, now: Date): PlannerData {
  if (after === before) return after
  const at = now.toISOString()
  const tasks = keepAhead(before.tasks, after.tasks, at)
  const lists = keepAhead(before.lists, after.lists, at)
  const areas = keepAhead(before.areas, after.areas, at)
  const plans = keepAhead(before.plans, after.plans, at)
  const fields = keepAhead(before.fields, after.fields, at)
  const searches = keepAhead(before.searches, after.searches, at)
  const proposals = keepAhead(before.proposals, after.proposals, at)
  const same = tasks === after.tasks && lists === after.lists && areas === after.areas && plans === after.plans && fields === after.fields && searches === after.searches && proposals === after.proposals
  if (same) return after
  return { ...after, tasks: tasks ?? after.tasks, lists: lists ?? after.lists, areas: areas ?? after.areas, plans: plans ?? after.plans, ...(fields && { fields }), ...(searches && { searches }), ...(proposals && { proposals }) }
}
```
