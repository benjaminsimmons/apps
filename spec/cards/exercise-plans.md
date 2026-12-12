# exercise plans.ts

**File:** `src/exercise/plans.ts`
**Tests:** `tests/exercise-plans.test.ts`
**Depends on:** `src/shared/records.ts`, `src/exercise/types.ts`

## Purpose
Making, renaming, copying and deleting weekly plans, and choosing whether a plan is in use (its exercises show
on the Today page). Every function takes the data and returns new data; a mistake throws an `ExerciseError`.

## Interface
```ts
import type { ExerciseData } from './types.ts'

export const PLAN_NAME_BLANK = 'Give the plan a name.'
export const PLAN_NAME_LONG = 'Keep the plan name under 100 characters.'
export const NO_PLAN = 'That plan no longer exists.'

export function addPlan(data: ExerciseData, name: string, now: Date, id: string): ExerciseData
export function renamePlan(data: ExerciseData, id: string, name: string, now: Date): ExerciseData
export function deletePlan(data: ExerciseData, id: string, now: Date): ExerciseData
export function copyPlan(data: ExerciseData, id: string, now: Date, newId: string): ExerciseData
export function setPlanActive(data: ExerciseData, id: string, active: boolean, now: Date): ExerciseData
```

## Rules
- **imports**: the file has exactly these import lines:
  ```ts
  import { touch } from '../shared/records.ts'
  import { ExerciseError } from './types.ts'
  import type { ExerciseData, Plan } from './types.ts'
  ```
- **check-name**: `addPlan` and `renamePlan` trim the name; a blank name throws `new ExerciseError(PLAN_NAME_BLANK)`, one over 100 characters throws `PLAN_NAME_LONG`. Two plans may have the same name.
- **add-plan**: `addPlan` appends `{ id, name: trimmed name, active: true, items: [], updatedAt: now.toISOString() }` to `plans`.
- **by-id**: every change finds its plan by id in the full list (`data.plans.map((p) => p.id === id ? … : p)`). `renamePlan`, `deletePlan`, `copyPlan` and `setPlanActive` throw `NO_PLAN` for a plan id that is unknown or `deleted: true`, checked before anything else.
- **rename**: `renamePlan` sets the trimmed name and touches the plan with `touch(plan, now)`.
- **delete**: `deletePlan` marks the plan `deleted: true` and touches it. Logged sets are kept.
- **copy**: `copyPlan` appends `const copy: Plan = { id: newId, name: 'Copy of ' + plan.name, active: false, items, updatedAt: now.toISOString() }` (typed `Plan`, so the `Plan` import is used), where `items` is `plan.items.map((i) => ({ ...i, target: { ...i.target } }))`, so changing the copy never changes the original. The copy starts not in use, so its exercises do not show twice on the Today page.
- **active**: `setPlanActive` sets `active` and touches the plan. Other plans are left as they are: several plans may be in use at once.

## Out of scope
The items in a plan (`planItems.ts`), templates (`templates.ts`).
