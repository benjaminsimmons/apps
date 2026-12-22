# planner sprintPlanTasks.ts

**File:** `src/planner/sprintPlanTasks.ts`
**Tests:** `tests/planner-sprintPlanTasks.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/planViews.ts`, `src/shared/records.ts`

## Purpose
What the menu shows in sprint planning mode: each open Focus plan with its open tasks ("Have a sprint planning mode").

## Interface
```ts
import type { FocusPlan, PlannerData, Task } from './types.ts'

export interface SprintPlan {
  plan: FocusPlan
  /** The plan's tasks that are not done, in the order they are saved. */
  tasks: Task[]
}

export function sprintPlans(data: PlannerData): SprintPlan[]
```

## Rules
- **open-plans-tasks**: the plans are `openPlans(data)` from `./planViews.ts` (not finished, not deleted, earliest start first). Each plan's tasks are `live(data.tasks)` (from `../shared/records.ts`) whose `focusId` is the plan's id and that are not `done`.

## Out of scope
Ordering tasks within a plan.
