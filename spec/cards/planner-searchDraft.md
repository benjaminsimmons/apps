# planner searchDraft.ts

**File:** `src/planner/searchDraft.ts`
**Tests:** `tests/planner-searchDraft.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/query.ts`

## Purpose
Changes to an advanced search's groups of conditions as the person edits them.

## Rules
- **groups**: a group is made by adding to it and goes when it is empty.
- **move**: a dropped condition takes the place of the one it is dropped on; the arrows cross group edges.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Condition } from './types.ts'
import type { SearchField } from './query.ts'

/** Where a condition is: its group and its place in it. */
export interface At { group: number; index: number }

/** A condition on `field` that tests nothing yet, so the person fills it in. */
export function newCondition(field: SearchField, id: string): Condition {
  switch (field.kind) {
    case 'choice': return { id, field: field.key, values: [] }
    case 'check': return { id, field: field.key, yes: true }
    case 'text': return { id, field: field.key, text: '' }
    default: return { id, field: field.key, from: '', to: '' }
  }
}

const copy = (groups: Condition[][]) => groups.map((g) => [...g])
const tidy = (groups: Condition[][]) => groups.filter((g) => g.length > 0)

/** Adds `c` at the end of a group; a group one past the last is a new OR group. */
export function addCondition(groups: Condition[][], group: number, c: Condition): Condition[][] {
  const next = copy(groups)
  if (group >= next.length) next.push([c])
  else next[group].push(c)
  return next
}

export function setCondition(groups: Condition[][], at: At, c: Condition): Condition[][] {
  const next = copy(groups)
  next[at.group][at.index] = c
  return next
}

/** Takes a condition off; a group left empty goes. */
export function removeCondition(groups: Condition[][], at: At): Condition[][] {
  const next = copy(groups)
  next[at.group].splice(at.index, 1)
  return tidy(next)
}

/** The draft after the condition at `from` is dropped on `to`: it takes that place, in its own group or another. */
export function moveCondition(groups: Condition[][], from: At, to: At): Condition[][] {
  const moved = groups[from.group]?.[from.index]
  if (moved === undefined || groups[to.group] === undefined || (from.group === to.group && from.index === to.index)) return groups
  const next = copy(groups)
  next[from.group].splice(from.index, 1)
  next[to.group].splice(Math.min(to.index, next[to.group].length), 0, moved)
  return tidy(next)
}

/** Moves a condition one place up (-1) or down (1); past the edge of its group it goes to the end of the group before, or the start of the next. */
export function stepCondition(groups: Condition[][], at: At, dir: -1 | 1): Condition[][] {
  const group = groups[at.group]
  const target = at.index + dir
  if (target >= 0 && target < group.length) {
    const next = copy(groups)
    ;[next[at.group][at.index], next[at.group][target]] = [next[at.group][target], next[at.group][at.index]]
    return next
  }
  const other = at.group + dir
  if (other < 0 || other >= groups.length) return groups
  return moveCondition(groups, at, { group: other, index: dir === -1 ? groups[other].length : 0 })
}
```
