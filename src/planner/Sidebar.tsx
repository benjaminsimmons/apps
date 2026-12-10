import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { routeHash } from '../shared/router.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, listTasks, openCount } from './views.ts'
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
  const { data, today, current, onAddList, onPick } = props
  
  const [newListName, setNewListName] = useState('')
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onAddList(newListName)) {
      setNewListName('')
    }
  }
  
  const item = (href: string, icon: IconName, name: string, isCurrent: boolean, count: number, area?: string) => (
    <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={() => { if (onPick) onPick() }}>
      <Icon name={icon} />
      <span className="name">{name}</span>
      {area !== undefined && <span className="area">{area}</span>}
      {count > 0 && <span className="count">{count}</span>}
    </a>
  )
  
  const myDayCount = openCount(myDayTasks(data, today))
  const importantCount = importantTasks(data).length
  const plannedCount = plannedTasks(data).length
  
  const areaMap = new Map(data.areas.map(area => [area.id, area.name]))
  
  return (
    <nav id="planner-menu" className="sidebar" aria-label="Planner">
      <ul className="views">
        {item(routeHash({ app: 'planner', view: 'my-day' }), 'sun', 'My Day', current === 'my-day', myDayCount)}
        {item(routeHash({ app: 'planner', view: 'important' }), 'star', 'Important', current === 'important', importantCount)}
        {item(routeHash({ app: 'planner', view: 'planned' }), 'calendar', 'Planned', current === 'planned', plannedCount)}
      </ul>
      
      <h2>Lists</h2>
      <ul className="lists">
        {liveLists(data).map(list => {
          const count = openCount(listTasks(data, list.id))
          const areaName = data.settings.extras && list.areaId ? areaMap.get(list.areaId) : undefined
          const isCurrent = current === 'list:' + list.id
          return (
            <li key={list.id}>
              {item(
                routeHash({ app: 'planner', view: 'list', id: list.id }),
                'list',
                list.name,
                isCurrent,
                count,
                areaName
              )}
            </li>
          )
        })}
      </ul>
      
      <form className="new-list" onSubmit={handleSubmit}>
        <label htmlFor="new-list">New list</label>
        <input 
          id="new-list" 
          type="text" 
          autoComplete="off"
          value={newListName}
          onChange={(e) => setNewListName(e.target.value)}
        />
        <button type="submit">Add list</button>
      </form>
      
      <ul className="more">
        {data.settings.extras && item(routeHash({ app: 'planner', view: 'focus' }), 'target', 'Focus plans', current === 'focus', 0)}
        {item(routeHash({ app: 'planner', view: 'transfer' }), 'swap', 'Import and export', current === 'transfer', 0)}
        {item(routeHash({ app: 'planner', view: 'summary' }), 'chart', 'Summary', current === 'summary', 0)}
        {item(routeHash({ app: 'planner', view: 'settings' }), 'settings', 'Settings', current === 'settings', 0)}
        {item(routeHash({ app: 'planner', view: 'guide' }), 'book', 'Guide', current === 'guide', 0)}
        {item(routeHash({ app: 'planner', view: 'how-it-works' }), 'info', 'How it works', current === 'how-it-works', 0)}
        {item(routeHash({ app: 'planner', view: 'for-ai' }), 'sparkle', 'For AI assistants', current === 'for-ai', 0)}
        {item('#/', 'apps', 'All apps', false, 0)}
      </ul>
    </nav>
  )
}
