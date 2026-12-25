# exercise PlansPage.tsx

**File:** `src/exercise/PlansPage.tsx`
**Tests:** `tests/exercise-PlansPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/shared/records.ts`, `src/shared/dates.ts`, `src/exercise/types.ts`, `src/exercise/actions.ts`, `src/exercise/draft.ts`, `src/exercise/views.ts`, `src/exercise/DraftPlan.tsx`, `src/exercise/PlanEditor.tsx`, `src/exercise/PlanTools.tsx`, `src/exercise/PlansView.tsx`, `src/exercise/PlanUpdatePanel.tsx`

## Purpose
Exercise planner's plans: the list when `planId` is null, otherwise that plan, each with Gemini's drafts. A plan
also has "Update with an AI", which saves the chosen changes as a new version of the plan.

## Interface
```ts
import type { FetchLike } from '../shared/driveStore.ts'
import type { ExerciseData } from './types.ts'
import type { ExerciseActions } from './actions.ts'

export interface PlansPageProps {
  data: ExerciseData
  /** The plan the address names, or null for the list of plans. */
  planId: string | null
  actions: ExerciseActions
  geminiKey: string
  fetchFn: FetchLike
  /** Called with a plan's id after it is made, drafted, copied or saved as a new version. */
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
- **update**: on a plan's page, after `DraftPlan` and never on the list, there is a `PlanUpdatePanel` with these props:
  - `key={plan.id}`;
  - `schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href}`;
  - `today={todayString()}` (from `../shared/dates.ts`);
  - `askGemini`: null with no Gemini key, otherwise `(prompt) => askGemini(props.fetchFn, geminiKey, prompt)`.
- **version**: the panel's `onSave(draft)` calls `saveVersion(plan, draft)`:
  1. It calls `actions.saveDraft(draft)`, and gives false when that gives null.
  2. The new version takes the old plan's place. When the old plan is in use, `actions.setPlanActive(old.id, false)`; when it is not, `actions.setPlanActive(newId, false)`.
  3. Then `onMade(newId)`, and it gives true. The old plan's exercises are never changed.
- **e2e-safe**: the browser test `e2e/exercise.spec.ts` must still pass, so on a plan's page:
  - exactly one `details.draft-plan`;
  - one control each labelled `Day`, `Exercise` and `Use this plan on the Today page`;
  - one button named `Ask Gemini`;
  - the update box is closed when the page opens.

## Shape
```tsx
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import { live } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { ExerciseActions } from './actions.ts'
import { DRAFT_NOTHING, draftPrompt, parseDraftReply, type PlanDraft } from './draft.ts'
import { itemText, liveExercises, livePlans, measuresOf, planDays } from './views.ts'
import { DraftPlan } from './DraftPlan.tsx'
import { PlanEditor } from './PlanEditor.tsx'
import { PlanTools } from './PlanTools.tsx'
import { PlansView } from './PlansView.tsx'
import { PlanUpdatePanel } from './PlanUpdatePanel.tsx'

export interface PlansPageProps { /* as in the Interface */ }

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
  const sendToGemini = geminiKey === '' ? null : (prompt: string): Promise<string> => askGemini(props.fetchFn, geminiKey, prompt)
  const saveVersion = (old: Plan, draft: PlanDraft): boolean => {
    const id = actions.saveDraft(draft)
    if (id === null) return false
    actions.setPlanActive(old.active ? old.id : id, false)
    props.onMade(id)
    return true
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
      <PlanUpdatePanel key={plan.id} data={data} plan={plan} schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href}
        today={todayString()} askGemini={sendToGemini} onSave={(draft) => saveVersion(plan, draft)} />
    </PlanEditor>
  )
}
```

## Out of scope
The boxes and wording, which are in the views and panels.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { live } from '../shared/records.ts'
import type { ExerciseData, Plan } from './types.ts'
=======
import { live } from '../shared/records.ts'
import { todayString } from '../shared/dates.ts'
import type { ExerciseData, Plan } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { PlansView } from './PlansView.tsx'

=======
import { PlansView } from './PlansView.tsx'
import { PlanUpdatePanel } from './PlanUpdatePanel.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
  /** Called with a plan's id after it is made, drafted or copied. */
=======
  /** Called with a plan's id after it is made, drafted, copied or saved as a new version. */
>>>>>>> REPLACE
<<<<<<< SEARCH
    return found
  }
=======
    return found
  }
  const sendToGemini = geminiKey === '' ? null : (prompt: string): Promise<string> => askGemini(props.fetchFn, geminiKey, prompt)
  const saveVersion = (old: Plan, draft: PlanDraft): boolean => {
    const id = actions.saveDraft(draft)
    if (id === null) return false
    actions.setPlanActive(old.active ? old.id : id, false)
    props.onMade(id)
    return true
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
        onSave={(draft) => actions.adjustPlan(plan.id, draft)} />
    </PlanEditor>
=======
        onSave={(draft) => actions.adjustPlan(plan.id, draft)} />
      <PlanUpdatePanel key={plan.id} data={data} plan={plan} schemaUrl={new URL('schemas/exercise.schema.json', document.baseURI).href}
        today={todayString()} askGemini={sendToGemini} onSave={(draft) => saveVersion(plan, draft)} />
    </PlanEditor>
>>>>>>> REPLACE
```
