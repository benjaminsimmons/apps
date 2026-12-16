import { useState, type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, openCount, listTasks } from './views.ts'
import { runningPlans, daysLeft, planProgress } from './focus.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'

export interface SidebarProps {
  data: PlannerData
  today: DateString
  /** Which page is shown: 'my-day', 'important', 'planned', 'list:' + a list id, 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works' or 'for-ai'. */
  current: string
  onAddList: (name: string) => boolean
  /** Called when any link in the menu is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function Sidebar(props: SidebarProps): JSX.Element {
  const [runningPlanId, setRunningPlanId] = useState<string>(() => 
    localStorage.getItem('planner-running-plan') || 
    (runningPlans(props.data, props.today).length > 0 ? runningPlans(props.data, props.today)[0].id : '')
  )

  const areaOf = (areaId: string | null): string | undefined => {
    if (!props.data.settings.extras || areaId === null) return undefined
    return props.data.areas.find((a) => a.id === areaId && !a.deleted)?.name
  }

  const item = (key: string, href: string, icon: IconName, name: string, isCurrent: boolean, count: number, area?: string) => (
    <li key={key}>
      <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={() => { if (props.onPick) props.onPick() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {area !== undefined && <span className="area">{area}</span>}
        {count > 0 && <span className="count">{count}</span>}
      </a>
    </li>
  )

  const runningPlansList = runningPlans(props.data, props.today)
  const currentRunningPlan = runningPlansList.find(p => p.id === runningPlanId) || runningPlansList[0]

  return (
    <nav id="planner-menu" className="sidebar" aria-label="Planner">
      {props.data.settings.extras && runningPlansList.length > 0 && currentRunningPlan && (
        <div className="running-plan">
          <a 
            href={routeHash({ app: 'planner', view: 'focus' })} 
            className="plan-link"
            onClick={() => { if (props.onPick) props.onPick() }}
          >
            <Icon name="target" />
            <span className="name">{currentRunningPlan.name}</span>
            <span className="plan-facts">
              {daysLeft(currentRunningPlan, props.today) + ' · ' + planProgress(props.data, currentRunningPlan.id).done + ' of ' + planProgress(props.data, currentRunningPlan.id).total + ' tasks done'}
            </span>
          </a>
          {runningPlansList.length > 1 && (
            <>
              <label htmlFor="running-plan" className="sr-only">Show running plan</label>
              <select 
                id="running-plan"
                value={currentRunningPlan.id}
                onChange={(e) => {
                  const newId = e.target.value
                  setRunningPlanId(newId)
                  localStorage.setItem('planner-running-plan', newId)
                }}
              >
                {runningPlansList.map(plan => (
                  <option key={plan.id} value={plan.id}>{plan.name}</option>
                ))}
              </select>
            </>
          )}
        </div>
      )}

      <ul className="views">
        {item(
          'my-day',
          routeHash({ app: 'planner', view: 'my-day' }),
          'sun',
          'My Day',
          props.current === 'my-day',
          openCount(myDayTasks(props.data, props.today))
        )}
        {item(
          'important',
          routeHash({ app: 'planner', view: 'important' }),
          'star',
          'Important',
          props.current === 'important',
          importantTasks(props.data).length
        )}
        {item(
          'planned',
          routeHash({ app: 'planner', view: 'planned' }),
          'calendar',
          'Planned',
          props.current === 'planned',
          plannedTasks(props.data).length
        )}
      </ul>

      <h2>Lists</h2>
      <ul className="lists">
        {liveLists(props.data).map(list => 
          item(
            list.id,
            routeHash({ app: 'planner', view: 'list', id: list.id }),
            'list',
            list.name,
            props.current === 'list:' + list.id,
            openCount(listTasks(props.data, list.id)),
            areaOf(list.areaId)
          )
        )}
      </ul>

      <form className="new-list" onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.querySelector('input') as HTMLInputElement
        if (props.onAddList(input.value)) {
          input.value = ''
        }
      }}>
        <label htmlFor="new-list">New list</label>
        <input id="new-list" type="text" autoComplete="off" />
        <button type="submit">Add list</button>
      </form>

      <ul className="more">
        {props.data.settings.extras && item(
          'focus',
          routeHash({ app: 'planner', view: 'focus' }),
          'target',
          'Focus plans',
          props.current === 'focus',
          0
        )}
        {item(
          'transfer',
          routeHash({ app: 'planner', view: 'transfer' }),
          'swap',
          'Import and export',
          props.current === 'transfer',
          0
        )}
        {item(
          'summary',
          routeHash({ app: 'planner', view: 'summary' }),
          'chart',
          'Summary',
          props.current === 'summary',
          0
        )}
        {item(
          'settings',
          routeHash({ app: 'planner', view: 'settings' }),
          'settings',
          'Settings',
          props.current === 'settings',
          0
        )}
        {item(
          'guide',
          routeHash({ app: 'planner', view: 'guide' }),
          'book',
          'Guide',
          props.current === 'guide',
          0
        )}
        {item(
          'how-it-works',
          routeHash({ app: 'planner', view: 'how-it-works' }),
          'info',
          'How it works',
          props.current === 'how-it-works',
          0
        )}
        {item(
          'for-ai',
          routeHash({ app: 'planner', view: 'for-ai' }),
          'sparkle',
          'For AI assistants',
          props.current === 'for-ai',
          0
        )}
        <li>
          <a href="#/">
            <Icon name="apps" />
            <span className="name">All apps</span>
          </a>
        </li>
      </ul>
    </nav>
  )
}
