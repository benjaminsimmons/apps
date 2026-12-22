import { type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, openCount, listTasks } from './views.ts'
import { RunningPlan } from './RunningPlan.tsx'
import { useDragOrder, type DragRowProps } from './useDragOrder.ts'
import type { DateString, PlannerData, Area, PlannerList } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'
import { live } from '../shared/records.ts'
import { liveAreas } from './focus.ts'
import { listColour } from './listColours.ts'
import { SprintPlans } from './SprintPlans.tsx'
import { useSprintMode } from './useSprintMode.ts'
import { waitingTasks } from './waiting.ts'
import { codingOn } from './codingSetting.ts'
import { liveProposals } from './proposals.ts'

export interface SidebarProps {
  data: PlannerData
  today: DateString
  /** Which page is shown: 'my-day', 'important', 'planned', 'list:' + a list id, 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works' or 'for-ai'. */
  current: string
  onAddList: (name: string) => boolean
  /** Called when any link in the menu is clicked, so the phone drawer can close. */
  onPick?: () => void
  /** Saves a new order for the lists after one is dragged. */
  onOrderLists?: (ids: string[]) => void
  /** Moves a task dragged from a list page onto a list in the menu. */
  onDropTask?: (taskId: string, listId: string) => void
  /** Puts a task dragged from a list page into the Focus plan shown at the top of the menu. */
  onDropPlan?: (taskId: string, planId: string) => void
  /** Takes a task off its Focus plan, in sprint planning mode. */
  onLeavePlan?: (taskId: string) => void
  /** Hides the menu on a computer; no Hide menu button when not given. */
  onHide?: () => void
}

/** How many open tasks wait for Ben, plans and builds together. */
function waitingCount(data: PlannerData): number {
  const { plan, build } = waitingTasks(data)
  return plan.length + build.length
}

export function Sidebar(props: SidebarProps): JSX.Element {
  const extras = props.data.settings.extras
  const lists = liveLists(props.data)
  const areas = live(props.data.areas)
  const [sprintOn, setSprint] = useSprintMode()
  // Proposed changes waiting for Accept or Dismiss, counted beside Settings.
  const proposed = liveProposals(props.data).length
  const sprint = extras && sprintOn
  
  const inArea = (list: PlannerList) => extras && list.areaId != null && areas.some((a) => a.id === list.areaId)
  
  const drag = useDragOrder(liveLists(props.data).map((l) => l.id), (ids) => { props.onOrderLists?.(ids) })
  
  const group = (area: Area) => {
    const members = lists.filter((l) => l.areaId === area.id)
    if (members.length === 0) return null
    return (
      <section key={area.id} className="area-group" aria-labelledby={'group-' + area.id}>
        <h3 id={'group-' + area.id}>{area.name}</h3>
        <ul className="lists">{members.map(listItem)}</ul>
      </section>
    )
  }
  
  const archived = extras ? areas.filter((a) => a.archived === true && lists.some((l) => l.areaId === a.id)) : []
  
  const item = (key: string, href: string, icon: IconName, name: string, isCurrent: boolean, count: number, area?: string,
    drag?: DragRowProps, dropTarget?: boolean, colour?: string | null, countNote?: string) => (
    <li key={key} className={dropTarget ? 'drop-target' : undefined} {...drag}>
      <a href={href} aria-current={isCurrent ? 'page' : undefined} data-colour={colour ?? undefined} onClick={() => { if (props.onPick) props.onPick() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {area !== undefined && <span className="area">{area}</span>}
        {count > 0 && <span className="count">{count}</span>}
        {count > 0 && countNote !== undefined && <span className="sr-only">{countNote}</span>}
      </a>
    </li>
  )
  
  const listItem = (list: PlannerList) => {
    const listId = list.id
    const isCurrent = props.current === 'list:' + listId
    const count = openCount(listTasks(props.data, listId))
    const dragProps = props.onOrderLists ? drag.rowProps(listId) : undefined
    const dropTarget = props.onOrderLists !== undefined && drag.over === listId && drag.dragging !== listId
    
    // Create a custom onDrop handler that checks for task drops and calls onDropTask
    const rowProps = dragProps ? {
      ...dragProps,
      onDrop: (e: React.DragEvent) => {
        e.preventDefault()
        // Check if this is a task drop
        const taskId = e.dataTransfer?.getData('application/x-planner-task')
        if (taskId && props.onDropTask) {
          props.onDropTask(taskId, listId)
        }
        // Always call the original drag handler to clear highlight
        dragProps.onDrop(e)
      }
    } : undefined
    
    return item(
      listId,
      routeHash({ app: 'planner', view: 'list', id: listId }),
      'list',
      list.name,
      isCurrent,
      count,
      undefined, // area is no longer part of the link structure
      rowProps,
      dropTarget,
      listColour(list)
    )
  }
  
  return (
    <nav id="planner-menu" className="sidebar" aria-label="Planner">
      {props.onHide && (
        <button type="button" className="panel-hide secondary" aria-controls="planner-menu" aria-expanded="true" onClick={props.onHide}>Hide menu</button>
      )}
      {extras && (
        <button type="button" className="sprint-toggle" aria-pressed={sprint} onClick={() => { setSprint(!sprint) }}>Sprint planning</button>
      )}
      {sprint ? (
        <SprintPlans data={props.data} onPick={props.onPick}
          onDropPlan={(taskId, planId) => { props.onDropPlan?.(taskId, planId) }} onLeavePlan={(taskId) => { props.onLeavePlan?.(taskId) }} />
      ) : (<>
      <RunningPlan data={props.data} today={props.today} onPick={props.onPick} onDropTask={props.onDropPlan} />
      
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
        {item(
          'waiting',
          routeHash({ app: 'planner', view: 'waiting' }),
          'inbox',
          'Waiting for you',
          props.current === 'waiting',
          waitingCount(props.data)
        )}
        {codingOn(props.data) && item(
          'agents',
          routeHash({ app: 'planner', view: 'agents' }),
          'apps',
          'Agents',
          props.current === 'agents',
          0
        )}
      </ul>
      
      <h2>Lists</h2>
      <ul className="lists">{lists.filter((l) => !inArea(l)).map(listItem)}</ul>
      {extras && liveAreas(props.data).filter((a) => a.archived !== true).map(group)}
      {archived.length > 0 && (
        <details className="archive">
          <summary>Archive</summary>
          {archived.map(group)}
        </details>
      )}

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
      </>)}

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
          'bulk',
          routeHash({ app: 'planner', view: 'bulk' }),
          'wand',
          'Change in bulk',
          props.current === 'bulk',
          0
        )}
        {item(
          'settings',
          routeHash({ app: 'planner', view: 'settings', id: proposed > 0 ? 'proposals' : null }),
          'settings',
          'Settings',
          props.current === 'settings',
          proposed,
          undefined, undefined, undefined, undefined,
          proposed === 1 ? ' proposed change' : ' proposed changes'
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
