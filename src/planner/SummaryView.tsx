import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { myDayTasks, overdueTasks, liveLists, listTasks } from './views.ts'
import { formatDue } from './dates.ts'
import { openPlans, planProgress } from './focus.ts'

export function SummaryView(props: { data: PlannerData; today: DateString }): JSX.Element {
  const { data, today } = props
  
  const myDay = myDayTasks(data, today)
  const overdue = overdueTasks(data, today)
  const lists = liveLists(data)
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Summary</h1>
      <p>Today is {today}.</p>
      
      <h2>My Day</h2>
      {myDay.length > 0 ? (
        <ul>
          {myDay.map(task => (
            <li key={task.id}>
              {task.title}
              {task.due && ` (due ${formatDue(task.due, today)})`}
            </li>
          ))}
        </ul>
      ) : (
        <p>Nothing in My Day.</p>
      )}
      
      <h2>Overdue</h2>
      {overdue.length > 0 ? (
        <ul>
          {overdue.map(task => {
            const list = data.lists.find(l => l.id === task.listId)
            return (
              <li key={task.id}>
                {task.title}, due {formatDue(task.due!, today)}, in {list?.name}
              </li>
            )
          })}
        </ul>
      ) : (
        <p>Nothing overdue.</p>
      )}
      
      <h2>Lists</h2>
      <ul>
        {lists.map(list => (
          <li key={list.id}>
            {list.name}: {listTasks(data, list.id).filter(t => !t.done).length} to do
          </li>
        ))}
      </ul>
      
      {data.settings.extras && openPlans(data).length > 0 && (
        <>
          <h2>Focus plans</h2>
          <ul>
            {openPlans(data).map((plan) => {
              const progress = planProgress(data, plan.id)
              return (
                <li key={plan.id}>
                  {plan.name}: {progress.done} of {progress.total} done, ends {formatDue(plan.end, today)}.
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
