import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { currentPlan, planProgress } from './focus.ts'
import { addDays, formatDue } from './dates.ts'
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
  
  const [planName, setPlanName] = useState('')
  const [planGoal, setPlanGoal] = useState('')
  
  const current = currentPlan(data, today)
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onAddPlan(planName, planGoal, today, addDays(today, 13))) {
      setPlanName('')
      setPlanGoal('')
    }
  }
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Focus plans</h1>
      <p>A Focus plan is a short burst of work: choose a goal and an end date, then add tasks to it from each task's details.</p>
      
      {current ? (
        <article className="plan" aria-labelledby="current-plan">
          <h2 id="current-plan">{current.name}</h2>
          {current.goal && <p>{current.goal}</p>}
          <p>Ends {formatDue(current.end, today)}</p>
          {(() => {
            const progress = planProgress(data, current.id)
            return <p>{progress.done} of {progress.total} done</p>
          })()}
          
          <ul className="tasks">
            {data.tasks
              .filter(task => task.focusId === current.id && !task.deleted)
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
            onClick={() => onFinish(current.id)}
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
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            required
          />
        </p>
        
        <p>
          <label htmlFor="plan-goal">Goal</label>
          <input
            id="plan-goal"
            type="text"
            value={planGoal}
            onChange={(e) => setPlanGoal(e.target.value)}
          />
        </p>
        
        <p>
          <label htmlFor="plan-start">Start</label>
          <input
            id="plan-start"
            type="date"
            value={today}
            readOnly
          />
        </p>
        
        <p>
          <label htmlFor="plan-end">End</label>
          <input
            id="plan-end"
            type="date"
            value={addDays(today, 13)}
            readOnly
          />
        </p>
        
        <button type="submit">Start plan</button>
      </form>
      
      {data.plans.some(plan => plan.finished && !plan.deleted) && (
        <>
          <h2>Finished plans</h2>
          <ul>
            {data.plans
              .filter(plan => plan.finished && !plan.deleted)
              .map(plan => {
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
