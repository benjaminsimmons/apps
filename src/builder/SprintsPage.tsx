/** App Builder's one page for sprints ("App Builder: one Sprints page and menu box, with only Focus plans left in
 * Planner"): choose a sprint or start one, then work through its three tabs, Choose tasks, Progress and Review. */
import { useEffect, useRef, useState, type JSX } from 'react'
import { addDays } from '../shared/dates.ts'
import { live } from '../shared/records.ts'
import { planProgress } from '../planner/planViews.ts'
import { planFacts } from '../planner/planWhen.ts'
import type { Actions } from '../planner/actions.ts'
import type { DateString, FocusPlan, PlannerData } from '../planner/types.ts'
import { SprintChoose } from './SprintChoose.tsx'
import { SprintForm } from './SprintForm.tsx'
import { SprintProgress } from './SprintProgress.tsx'
import { SprintReview } from './SprintReview.tsx'
import { currentSprint, finishedSprints, openSprints, rememberSprint, sprintHash, useLastSprintId, type SprintTab } from './sprints.ts'

export interface SprintsPageProps {
  data: PlannerData
  today: DateString
  actions: Actions
  /** The sprint's id, from the address; '' for the current one. */
  planId: string
  /** The tab, from the address; left out for the one that suits the sprint. */
  tab?: string
  go: (hash: string) => void
  onOpen: (taskId: string) => void
}

const TABS: { tab: SprintTab; label: string }[] = [
  { tab: 'choose', label: 'Choose tasks' },
  { tab: 'progress', label: 'Progress' },
  { tab: 'review', label: 'Review' },
]

export function SprintsPage({ data, today, actions, planId, tab, go, onOpen }: SprintsPageProps): JSX.Element {
  const [adding, setAdding] = useState(false)
  const [address, setAddress] = useState(planId)
  // Choosing a sprint, here or in the menu, closes the New sprint form.
  if (address !== planId) {
    setAddress(planId)
    setAdding(false)
  }
  // Starting, finishing or reopening a sprint removes the button just pressed, so the heading takes the focus.
  const heading = useRef<HTMLHeadingElement>(null)
  const toTop = () => { heading.current?.focus() }
  const lastId = useLastSprintId()
  const open = openSprints(data)
  const finished = finishedSprints(data)
  const named = [...open, ...finished].find((p) => p.id === planId)
  const plan = named ?? currentSprint(data, lastId)
  const openId = plan !== null && !plan.finished ? plan.id : null
  useEffect(() => { if (openId !== null) rememberSprint(openId) }, [openId])

  const add = (f: { name: string; goal: string; start: DateString; end: DateString }) => {
    const id = actions.addSprint(f.name, f.goal, f.start, f.end)
    if (id === null) return false
    setAdding(false)
    go(sprintHash(id))
    toTop()
    return true
  }
  const none = open.length === 0 && finished.length === 0
  return (
    <section className="sprints" aria-labelledby="view-title">
      <h1 id="view-title" ref={heading} tabIndex={-1}>Sprints</h1>
      {planId !== '' && named === undefined && <p className="hint">That sprint is not here. It may have been deleted, or be a Focus plan in Planner.</p>}
      {none ? <p className="empty">No sprint yet. Start one below: give it a name, a goal and dates, then choose its tasks.</p> : (
        <div className="sprint-chooser">
          <label htmlFor="sprint" className="sr-only">Sprint</label>
          <select id="sprint" value={plan?.id ?? ''} onChange={(e) => { go(sprintHash(e.target.value)) }}>
            {plan === null && <option value="">Choose a sprint</option>}
            {open.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            {finished.length > 0 && <optgroup label="Finished">{finished.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
          </select>
          <button type="button" className="secondary" aria-expanded={adding} onClick={() => { setAdding(!adding) }}>New sprint</button>
        </div>
      )}
      {(adding || none) && <SprintForm id="new-sprint" from={{ name: '', goal: '', start: today, end: addDays(today, 13) }} button="Start sprint" onSave={add} />}
      {plan !== null && !adding && <SprintShown key={plan.id} data={data} today={today} actions={actions} plan={plan} tab={tab} go={go} onOpen={onOpen} toTop={toTop} />}
    </section>
  )
}

/** One sprint: its goal and dates, then its tabs; a finished one shows its review alone. */
function SprintShown({ data, today, actions, plan, tab, go, onOpen, toTop }: Omit<SprintsPageProps, 'planId'> & { plan: FocusPlan; toTop: () => void }): JSX.Element {
  const progress = planProgress(data, plan.id)
  // Chosen when the sprint opens, so the tab does not change under the person as its first task is added.
  const [first] = useState<SprintTab>(() => (live(data.tasks).some((t) => t.focusId === plan.id) ? 'progress' : 'choose'))
  const shown = plan.finished ? 'review' : TABS.find((t) => t.tab === tab)?.tab ?? first
  return (
    <>
      {plan.goal !== '' && <p className="sprint-goal"><strong>Goal:</strong> {plan.goal}</p>}
      {!plan.finished && <p className="sprint-facts">{planFacts(plan, progress, today)}</p>}
      {!plan.finished && (
        <details className="sprint-edit">
          <summary>Edit name, goal and dates</summary>
          <SprintForm id="edit-sprint" from={plan} button="Save sprint"
            onSave={(f) => actions.planDetails(plan.id, f.name, f.goal, f.start, f.end)} />
        </details>
      )}
      {!plan.finished && (
        <nav className="sprint-tabs" aria-label="Parts of this sprint">
          {TABS.map((t) => <a key={t.tab} href={sprintHash(plan.id, t.tab)} aria-current={t.tab === shown ? 'page' : undefined}>{t.label}</a>)}
        </nav>
      )}
      {shown === 'choose' && <SprintChoose data={data} planId={plan.id} onPick={(p, t, to) => { actions.pickTask(p, t, to) }} onSearch={(p, s) => { actions.pickSearch(p, s) }} onOpen={onOpen} />}
      {shown === 'progress' && <SprintProgress data={data} plan={plan} today={today} actions={actions} onOpen={onOpen}
        onFinish={() => { if (actions.finishPlan(plan.id)) { go(sprintHash(plan.id)); toTop() } }} />}
      {shown === 'review' && <SprintReview data={data} planId={plan.id} onReopen={(id) => { if (actions.reopenPlan(id)) toTop() }}
        onReleaseNote={(taskId, releaseNote) => actions.save(taskId, { releaseNote })} />}
    </>
  )
}
