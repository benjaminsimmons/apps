# exercise PlansPage.tsx

**File:** `src/exercise/PlansPage.tsx`
**Tests:** `tests/exercise-PlansPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/shared/records.ts`, `src/exercise/types.ts`, `src/exercise/actions.ts`, `src/exercise/draft.ts`, `src/exercise/views.ts`, `src/exercise/DraftPlan.tsx`, `src/exercise/PlanEditor.tsx`, `src/exercise/PlanTools.tsx`, `src/exercise/PlansView.tsx`

## Purpose
Exercise planner's plans: the list when `planId` is null, otherwise that plan, each with Gemini's drafts.

## Interface
```ts
export interface PlansPageProps {
  data: ExerciseData
  /** The plan the address names, or null for the list of plans. */
  planId: string | null
  actions: ExerciseActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called with a plan's id after it is made, drafted or copied. */
  onMade: (id: string) => void
  /** Called after the plan is deleted. */
  onDeleted: () => void
}

export function PlansPage(props: PlansPageProps): JSX.Element
```

## Rules
- **missing**: a `planId` that is not a live plan shows `Plan not found` as the page title and `This plan no longer exists.`
- **made**: adding, saving a draft as a new plan and copying call `onMade` with the id they give, and nothing when it is null.
- **draft**: `draftWith(base)`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(DRAFT_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them.
- **adjust**: changing a plan with Gemini calls `actions.adjustPlan` and stays on its page.
- **delete**: `onDeleted` is called only when `actions.deletePlan` returns true. `PlanEditor` and `PlanTools` have `key={plan.id}`.

## Out of scope
The boxes and wording, which are in the views.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { ExerciseActions } from './actions.ts'
import { DRAFT_NOTHING, draftPrompt, parseDraftReply, type PlanDraft } from './draft.ts'
import { itemText, liveExercises, livePlans, measuresOf, planDays } from './views.ts'
import { DraftPlan } from './DraftPlan.tsx'
import { PlanEditor } from './PlanEditor.tsx'
import { PlanTools } from './PlanTools.tsx'
import { PlansView } from './PlansView.tsx'

export interface PlansPageProps {
  data: ExerciseData
  /** The plan the address names, or null for the list of plans. */
  planId: string | null
  actions: ExerciseActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called with a plan's id after it is made, drafted or copied. */
  onMade: (id: string) => void
  /** Called after the plan is deleted. */
  onDeleted: () => void
}

/** Exercise planner's list of plans, or one plan, each with Gemini's drafts. */
export function PlansPage(props: PlansPageProps): JSX.Element {
  const { data, planId, actions, geminiKey } = props
  const made = (id: string | null): boolean => {
    if (id !== null) props.onMade(id)
    return id !== null
  }
  const draftWith = (base: Plan | null) => geminiKey === '' ? null : async (text: string): Promise<PlanDraft> => {
    const answer = await askGemini(props.fetchFn, geminiKey, draftPrompt(text, data, base))
    const found = parseDraftReply(answer, data)
    if (found === null) throw new Error(DRAFT_NOTHING)
    return found
  }
  if (planId === null) {
    return (
      <PlansView plans={livePlans(data)} onAdd={(name) => made(actions.addPlan(name))}>
        <DraftPlan draft={draftWith(null)} adjusting={false} describe={(item) => itemText(data, item)}
          onSave={(draft) => made(actions.saveDraft(draft))} />
      </PlansView>
    )
  }
  const plan = live(data.plans).find((p) => p.id === planId)
  if (plan === undefined) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Plan not found</h1>
        <p>This plan no longer exists.</p>
      </section>
    )
  }
  return (
    <PlanEditor key={plan.id} plan={plan} days={planDays(data, plan)} exercises={liveExercises(data)} measuresFor={(id) => measuresOf(data, id)}
      onActive={(active) => actions.setPlanActive(plan.id, active)} onAdd={(input) => actions.addPlanItem(plan.id, input)}
      onRemove={(itemId) => actions.removePlanItem(plan.id, itemId)}>
      <PlanTools key={plan.id} plan={plan} onRename={(name) => actions.renamePlan(plan.id, name)}
        onCopy={() => { made(actions.copyPlan(plan.id)) }} onDelete={() => { if (actions.deletePlan(plan.id)) props.onDeleted() }} />
      <DraftPlan draft={draftWith(plan)} adjusting={true} describe={(item) => itemText(data, item)}
        onSave={(draft) => actions.adjustPlan(plan.id, draft)} />
    </PlanEditor>
  )
}
```
