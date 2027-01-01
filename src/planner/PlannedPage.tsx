import type { JSX } from 'react'
import type { DateString, FocusPlan, PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import { liveLists, plannedTasks } from './views.ts'
import { groupTasks, showPlanned } from './taskSort.ts'
import { TaskView } from './TaskView.tsx'
import { PlannedTools, usePlannedChoice } from './PlannedTools.tsx'

export interface PlannedPageProps {
  data: PlannerData
  /** Every plan, so a task in a sprint is shown under it and never as having none. */
  plans?: FocusPlan[]
  today: DateString
  /** The task whose details are open, or null. */
  selectedId: string | null
  actions: Actions
  onOpen: (taskId: string) => void
}

/** Every task with a due date, narrowed by Show and put under headings by Group by. */
export function PlannedPage({ data, plans = data.plans, today, selectedId, actions, onOpen }: PlannedPageProps): JSX.Element {
  const [choice, setChoice] = usePlannedChoice()
  const extras = data.settings.extras
  const lists = liveLists(data)
  const tasks = showPlanned(plannedTasks(data), choice.show, today)
  const groups = choice.by === 'none' || (choice.by === 'plan' && !extras) ? undefined : groupTasks(tasks, choice.by, lists, plans)
  return (
    <TaskView title="Planned" subtitle="Tasks with a due date, soonest first." tasks={tasks} lists={lists} showList={true} today={today}
      selectedId={selectedId} groups={groups} plans={extras ? plans : undefined}
      emptyText={choice.show === 'all' ? 'Tasks with a due date appear here.' : 'No tasks here. Choose All planned to see the rest.'}
      onAdd={(title, repeat, when) => actions.addTask('planned', null, title, repeat, when)}
      tools={<PlannedTools choice={choice} onChoice={setChoice} today={today} extras={extras} />}
      onToggle={(id) => { actions.toggle(id) }} onImportant={(id) => { actions.important(id) }} onOpen={onOpen} />
  )
}
