import { useEffect, useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerData } from './types.ts'
import { openPlans, planProgress } from './focus.ts'
import { workTotal } from './estimates.ts'
import { formatDue } from './dates.ts'
import { TaskRow } from './TaskRow.tsx'
import { ClearDate } from './ClearDate.tsx'
import { routeHash } from '../shared/router.ts'
import { useAppName } from './appParts.ts'

export interface FocusViewProps {
  data: PlannerData
  today: DateString
  onAddPlan: (name: string, goal: string, start: DateString, end: DateString) => boolean
  onFinish: (planId: string) => void
  /** Saves new start and end dates for a plan; true when they were saved. The date form shows only when this is given. */
  onPlanDates?: (planId: string, start: DateString, end: DateString) => boolean
  /** Saves a plan's new name and goal; true when they were saved. The form shows only when this is given. */
  onPlanDetails?: (planId: string, name: string, goal: string) => boolean
  /** Opens a finished plan again. Its Reopen button shows only when this is given. */
  onReopen?: (planId: string) => void
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
  /** What App Builder adds to each open plan; nothing in Planner. */
  planTools?: (plan: FocusPlan) => ReactNode
  /** How many tasks still to do in the plan show only in App Builder; none when not given. */
  openElsewhere?: (planId: string) => number
}

export function FocusView(props: FocusViewProps): JSX.Element {
  const { data, today, onAddPlan, onFinish, onPlanDates, onPlanDetails, onReopen, onToggle, onImportant, onOpen } = props
  // Planning and reviewing a sprint are App Builder's pages, so Planner's links say where they go.
  const inBuilder = useAppName() === 'builder' ? '' : ' in App Builder'
  
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(() => {
    const [year, month, day] = today.split('-').map(Number)
    const next = new Date(year, month - 1, day + 13)
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
  })
  
  const [firstId, setFirstId] = useState(() => localStorage.getItem('planner-running-plan'))
  useEffect(() => {
    const follow = () => { setFirstId(localStorage.getItem('planner-running-plan')) }
    window.addEventListener('planner-running-plan', follow)
    return () => { window.removeEventListener('planner-running-plan', follow) }
  }, [])
  
  const [savedDates, setSavedDates] = useState<Record<string, boolean>>({})
  const [changedDates, setChangedDates] = useState<Record<string, boolean>>({})
  const [savedDetails, setSavedDetails] = useState<Record<string, boolean>>({})
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onAddPlan(name, goal, start, end)) {
      setName('')
      setGoal('')
    }
  }
  
  // Get archived list IDs by finding lists whose areas are archived
  const archivedAreaIds = new Set(data.areas.filter(area => area.archived).map(area => area.id))
  const archivedListIds = new Set(data.lists.filter(list => 
    (list.areaId && archivedAreaIds.has(list.areaId)) || list.deleted
  ).map(list => list.id))
  
  const open = openPlans(data)
  const openPlansList = [...open.filter((p) => p.id === firstId), ...open.filter((p) => p.id !== firstId)]
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Focus plans</h1>
      <p>A Focus plan is a short burst of work: choose a goal and an end date, then add tasks to it from each task's details.</p>
      
      {openPlansList.length > 0 ? (
        openPlansList.map(plan => {
          const elsewhere = props.openElsewhere?.(plan.id) ?? 0
          const progress = planProgress(data, plan.id)
          const planTasks = data.tasks.filter(task => task.focusId === plan.id)
          const livePlanTasks = planTasks.filter(task => !task.deleted && !archivedListIds.has(task.listId))
          const workLeft = workTotal(livePlanTasks.filter(task => !task.done))
          
          const listName = plan.listId 
            ? data.lists.find(list => list.id === plan.listId)?.name
            : null
          
          return (
            <article key={plan.id} className="plan" aria-labelledby={'plan-' + plan.id}>
              <h2 id={'plan-' + plan.id}>{plan.name}</h2>
              {listName && <p>List: {listName}</p>}
              {plan.goal && <p>{plan.goal}</p>}
              <p>Ends {formatDue(plan.end, today)}</p>
              <p>{progress.done} of {progress.total} done</p>
              {workLeft && <p className="totals">Work left: {workLeft}</p>}
              
              {onPlanDetails && (
                <details className="plan-details">
                  <summary>Rename or change goal</summary>
                  <form onChange={() => { setSavedDetails(prev => ({ ...prev, [plan.id]: false })) }} onSubmit={(e) => {
                    e.preventDefault()
                    const formData = new FormData(e.currentTarget)
                    if (onPlanDetails(plan.id, formData.get('name') as string, formData.get('goal') as string)) {
                      setSavedDetails(prev => ({ ...prev, [plan.id]: true }))
                    }
                  }}>
                    <p>
                      <label htmlFor={'plan-name-' + plan.id}>Plan name</label>
                      <input id={'plan-name-' + plan.id} name="name" defaultValue={plan.name} maxLength={60} />
                    </p>
                    <p>
                      <label htmlFor={'plan-goal-' + plan.id}>Plan goal</label>
                      <textarea id={'plan-goal-' + plan.id} name="goal" defaultValue={plan.goal} maxLength={300} />
                    </p>
                    <p>
                      <button type="submit" aria-label={`Save name and goal: ${plan.name}`}>Save name and goal</button>
                    </p>
                    {savedDetails[plan.id] && (
                      <p role="status">Name and goal saved.</p>
                    )}
                  </form>
                </details>
              )}

              {onPlanDates && (
                <details className="plan-dates">
                  <summary>Change dates</summary>
                  <form onChange={(e) => {
                    const now = new FormData(e.currentTarget)
                    setChangedDates(prev => ({ ...prev, [plan.id]: now.get('start') !== plan.start || now.get('end') !== plan.end }))
                    setSavedDates(prev => ({ ...prev, [plan.id]: false }))
                  }} onReset={() => { setChangedDates(prev => ({ ...prev, [plan.id]: false })) }} onSubmit={(e) => {
                    e.preventDefault()
                    const formData = new FormData(e.target as HTMLFormElement)
                    const startVal = formData.get('start') as string
                    const endVal = formData.get('end') as string
                    if (onPlanDates(plan.id, startVal, endVal)) {
                      setSavedDates(prev => ({ ...prev, [plan.id]: true }))
                      setChangedDates(prev => ({ ...prev, [plan.id]: false }))
                    }
                  }}>
                    <p>
                      <label htmlFor={'plan-start-' + plan.id}>New start</label>
                      <span className="date-box">
                        <input
                          type="date"
                          id={'plan-start-' + plan.id}
                          name="start"
                          defaultValue={plan.start}
                        />
                        <ClearDate box={'plan-start-' + plan.id} what={'new start: ' + plan.name} />
                      </span>
                    </p>
                    <p>
                      <label htmlFor={'plan-end-' + plan.id}>New end</label>
                      <span className="date-box">
                        <input
                          type="date"
                          id={'plan-end-' + plan.id}
                          name="end"
                          defaultValue={plan.end}
                        />
                        <ClearDate box={'plan-end-' + plan.id} what={'new end: ' + plan.name} />
                      </span>
                    </p>
                    <p>
                      <button type="submit" aria-label={`Save dates: ${plan.name}`}>Save dates</button>
                      {changedDates[plan.id] && (
                        <button type="reset" className="secondary" aria-label={`Cancel changes: ${plan.name}`}>Cancel changes</button>
                      )}
                    </p>
                    {savedDates[plan.id] && (
                      <p role="status">Dates saved.</p>
                    )}
                  </form>
                </details>
              )}
              
              <ul className="tasks">
                {livePlanTasks.map(task => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    listName={null}
                    today={today}
                    selected={false}
                    onToggle={onToggle}
                    onImportant={onImportant}
                    onOpen={onOpen}
                  />
                ))}
              </ul>
              {props.planTools?.(plan)}
              <p><a href={routeHash({ app: 'builder', view: 'sprint-pick', id: plan.id })} aria-label={'Plan a sprint' + inBuilder + ': ' + plan.name}>Plan a sprint{inBuilder}</a></p>
              <p><a href={routeHash({ app: 'builder', view: 'sprint-review', id: plan.id })} aria-label={'Sprint review so far' + inBuilder + ': ' + plan.name}>Sprint review so far{inBuilder}</a></p>
              {elsewhere > 0 && <p className="hint">{(elsewhere === 1 ? '1 more task to do in this plan is' : elsewhere + ' more tasks to do in this plan are') + ' in App Builder. Finishing the plan takes ' + (elsewhere === 1 ? 'it' : 'them') + ' off it too.'}</p>}
              <button
                type="button"
                aria-label={`Finish ${plan.name}`}
                onClick={() => onFinish(plan.id)}
              >
                Finish this plan
              </button>
            </article>
          )
        })
      ) : (
        <p className="empty">No Focus plan yet. Start one below.</p>
      )}
      
      <h2>Start a Focus plan</h2>
      <form onSubmit={handleSubmit}>
        <p>
          <label htmlFor="plan-name">Name</label>
          <input
            id="plan-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor="plan-goal">Goal</label>
          <input
            id="plan-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </p>
        <p>
          <label htmlFor="plan-start">Start</label>
          <span className="date-box">
            <input
              id="plan-start"
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <ClearDate box="plan-start" what="start" />
          </span>
        </p>
        <p>
          <label htmlFor="plan-end">End</label>
          <span className="date-box">
            <input
              id="plan-end"
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
            <ClearDate box="plan-end" what="end" />
          </span>
        </p>
        <p>
          <button type="submit">Start plan</button>
        </p>
      </form>
      
      {data.plans.some(plan => plan.finished) && (
        <>
          <h2>Finished plans</h2>
          <ul>
            {data.plans
              .filter(plan => plan.finished)
              .map(plan => {
                const progress = planProgress(data, plan.id)
                return (
                  <li key={plan.id}>
                    <a href={routeHash({ app: 'builder', view: 'sprint-review', id: plan.id })} aria-label={plan.name + ': sprint review' + inBuilder}>{plan.name}</a>: {progress.done} of {progress.total} done
                    {onReopen && (
                      <>
                        {' '}
                        <button type="button" className="secondary" aria-label={`Reopen ${plan.name}`} onClick={() => onReopen(plan.id)}>Reopen</button>
                      </>
                    )}
                  </li>
                )
              })}
          </ul>
        </>
      )}
    </section>
  )
}
