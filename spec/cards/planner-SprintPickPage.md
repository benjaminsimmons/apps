# planner SprintPickPage.tsx

**File:** `src/planner/SprintPickPage.tsx`
**Tests:** `tests/planner-SprintPickPage.test.tsx`
**Depends on:** `src/planner/sprintPick.ts`, `src/planner/planViews.ts`, `src/planner/query.ts`, `src/shared/router.ts`

## Purpose
The Plan a sprint page ("Sprint planning mode for iphone"): choose the plan and its saved search, then tap each task into In plan or Not in plan. Made for the phone.

## Interface
As in the exact code below.

## Rules
- **choose**: a Plan menu of the open plans (changing it goes to that plan's page) and a Choose from menu of saved searches, with a link to Advanced search when there are none.
- **filters**: three buttons, Not decided, In plan and Not in plan, each with its count; Not decided is shown first.
- **rows**: each task's title opens Task details; it shows its size and any other plan it is in, and a button for each filter it is not in, named "<filter>: <title>", that saves the move at once.
- **no-plans**: with no open plan, the page says so and links to Focus plans.
- **remember**: the page remembers the plan it shows with `rememberPlan` in `localStorage` ("Planner: the sprint menu's Plan a sprint link opens the plan you were last on").

## Out of scope
Writing Planner files other than through the actions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useState, type JSX } from 'react'
=======
import { useEffect, useState, type JSX } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { FILTERS, pickCounts, pickRows, searchOf, sizeLine, type PickFilter } from './sprintPick.ts'
=======
import { FILTERS, pickCounts, pickRows, rememberPlan, searchOf, sizeLine, type PickFilter } from './sprintPick.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  if (plan === undefined) {
=======
  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  const shown = plan?.id
  useEffect(() => { if (shown !== undefined) rememberPlan(shown, localStorage) }, [shown])
  if (plan === undefined) {
>>>>>>> REPLACE
```
