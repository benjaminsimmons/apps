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
import { QuickChanges } from './QuickChanges.tsx'
import { siteUrl } from '../shared/appAddress.ts'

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
      <QuickChanges key={'quick-' + plan.id} data={data} plan={plan} exercises={liveExercises(data)}
        onChange={(items) => actions.adjustPlan(plan.id, { name: plan.name, items, skipped: 0 })} onSaveNew={(draft) => saveVersion(plan, draft)} />
      <DraftPlan draft={draftWith(plan)} adjusting={true} describe={(item) => itemText(data, item)}
        onSave={(draft) => actions.adjustPlan(plan.id, draft)} />
      <PlanUpdatePanel key={plan.id} data={data} plan={plan} schemaUrl={siteUrl('schemas/exercise.schema.json')}
        today={todayString()} askGemini={sendToGemini} onSave={(draft) => saveVersion(plan, draft)} />
    </PlanEditor>
  )
}
