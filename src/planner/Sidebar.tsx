import { type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, openCount, listTasks } from './views.ts'
import type { DateString, PlannerData } from './types.ts'
import { Icon } from '../shared/Icon.tsx'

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
  const { data, today, current, onAddList, onPick } = props
  
  const item = (
    key: string,
    href: string,
    icon: 'sun' | 'star' | 'calendar' | 'list' | 'target' | 'swap' | 'chart' | 'settings' | 'book' | 'info' | 'sparkle' | 'apps',
    name: string,
    isCurrent: boolean,
    count: number,
    area?: string
  ) => (
    <li key={key}>
      <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={() => { if (onPick) onPick() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {area !== undefined && <span className="area">{area}</span>}
        {count > 0 && <span className="count">{count}</span>}
      </a>
    </li>
  )
  
  const views = [
    item(
      'my-day',
      routeHash({ app: 'planner', view: 'my-day' }),
      'sun',
      'My Day',
      current === 'my-day',
      openCount(myDayTasks(data, today))
    ),
    item(
      'important',
      routeHash({ app: 'planner', view: 'important' }),
      'star',
      'Important',
      current === 'important',
      importantTasks(data).length
    ),
    item(
      'planned',
      routeHash({ app: 'planner', view: 'planned' }),
      'calendar',
      'Planned',
      current === 'planned',
      plannedTasks(data).length
    )
  ]
  
  const lists = liveLists(data).map(list => {
    const count = openCount(listTasks(data, list.id))
    let areaName: string | undefined
    
    if (data.settings.extras && list.areaId) {
      const area = data.areas.find(a => a.id === list.areaId)
      if (area) {
        areaName = area.name
      }
    }
    
    return item(
      list.id,
      routeHash({ app: 'planner', view: 'list', id: list.id }),
      'list',
      list.name,
      current === `list:${list.id}`,
      count,
      areaName
    )
  })
  
  const more = [
    data.settings.extras && item(
      'focus',
      routeHash({ app: 'planner', view: 'focus' }),
      'target',
      'Focus plans',
      current === 'focus',
      0
    ),
    item(
      'transfer',
      routeHash({ app: 'planner', view: 'transfer' }),
      'swap',
      'Import and export',
      current === 'transfer',
      0
    ),
    item(
      'summary',
      routeHash({ app: 'planner', view: 'summary' }),
      'chart',
      'Summary',
      current === 'summary',
      0
    ),
    item(
      'settings',
      routeHash({ app: 'planner', view: 'settings' }),
      'settings',
      'Settings',
      current === 'settings',
      0
    ),
    item(
      'guide',
      routeHash({ app: 'planner', view: 'guide' }),
      'book',
      'Guide',
      current === 'guide',
      0
    ),
    item(
      'how-it-works',
      routeHash({ app: 'planner', view: 'how-it-works' }),
      'info',
      'How it works',
      current === 'how-it-works',
      0
    ),
    item(
      'for-ai',
      routeHash({ app: 'planner', view: 'for-ai' }),
      'sparkle',
      'For AI assistants',
      current === 'for-ai',
      0
    ),
    item(
      'apps',
      '#/',
      'apps',
      'All apps',
      false,
      0
    )
  ].filter(Boolean) as JSX.Element[]
  
  return (
    <nav id="planner-menu" className="sidebar" aria-label="Planner">
      <ul className="views">
        {views}
      </ul>
      
      <h2>Lists</h2>
      <ul className="lists">
        {lists}
      </ul>
      
      <form className="new-list" onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.querySelector('input') as HTMLInputElement
        if (onAddList(input.value)) {
          input.value = ''
        }
      }}>
        <label htmlFor="new-list">New list</label>
        <input id="new-list" type="text" autoComplete="off" />
        <button type="submit">Add list</button>
      </form>
      
      <ul className="more">
        {more}
      </ul>
    </nav>
  )
}
