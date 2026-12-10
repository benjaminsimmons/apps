import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { currentPlan, planProgress } from './focus.ts'
import { formatDue, addDays } from './dates.ts'
import { TaskRow } from './TaskRow.tsx'

export interface FocusViewProps {
  data: PlannerData
  today: DateString
  onAddPlan: (name: string, goal: string, start: DateString, end: DateString) => boolean
  onFinish: (planId: string) => void
  onToggle: (taskId: string) => void
  onImportant: (taskId: string) => void
  onOpen: (taskId: string) => void
}

export function FocusView(props: FocusViewProps): JSX.Element {
  const { data, today, onAddPlan, onFinish, onToggle, onImportant, onOpen } = props
  
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(addDays(today, 13))
  
  const plan = currentPlan(data, today)
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onAddPlan(name, goal, start, end)) {
      setName('')
      setGoal('')
    }
  }
  
  const finishedPlans = data.plans.filter(p => p.finished && !p.deleted)
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Focus plans</h1>
      <p>A Focus plan is a short burst of work: choose a goal and an end date, then add tasks to it from each task's details.</p>
      
      {plan ? (
        <article className="plan" aria-labelledby="current-plan">
          <h2 id="current-plan">{plan.name}</h2>
          {plan.goal && <p>{plan.goal}</p>}
          <p>Ends {formatDue(plan.end, today)}</p>
          {(() => {
            const progress = planProgress(data, plan.id)
            return <p>{progress.done} of {progress.total} done</p>
          })()}
          
          <ul className="tasks">
            {data.tasks
              .filter(task => task.focusId === plan.id && !task.deleted)
              .map(task => (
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
          
          <button 
            type="button" 
            onClick={() => onFinish(plan.id)}
          >
            Finish this plan
          </button>
        </article>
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
          <input
            id="plan-start"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </p>
        
        <p>
          <label htmlFor="plan-end">End</label>
          <input
            id="plan-end"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </p>
        
        <button type="submit">Start plan</button>
      </form>
      
      {finishedPlans.length > 0 && (
        <>
          <h2>Finished plans</h2>
          <ul>
            {finishedPlans.map(plan => {
              const progress = planProgress(data, plan.id)
              return (
                <li key={plan.id}>
                  {plan.name}: {progress.done} of {progress.total} done
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
