import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import { liveLists, myDayTasks, importantTasks, plannedTasks, listTasks, openCount } from './views.ts'
import { routeHash } from '../shared/router.ts'

export interface SidebarProps {
  data: PlannerData
  today: DateString
  /** Which page is shown: 'my-day', 'important', 'planned', 'list:' + a list id, 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works' or 'for-ai'. */
  current: string
  onAddList: (name: string) => boolean
}

export function Sidebar(props: SidebarProps): JSX.Element {
  const { data, today, current, onAddList } = props
  const [newListName, setNewListName] = useState('')
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onAddList(newListName)) {
      setNewListName('')
    }
  }
  
  const isCurrent = (view: string) => current === view
  const isCurrentList = (listId: string) => current === `list:${listId}`
  
  const myDayCount = openCount(myDayTasks(data, today))
  const importantCount = importantTasks(data).length
  const plannedCount = plannedTasks(data).length
  
  return (
    <nav className="sidebar" aria-label="Planner">
      <ul className="views">
        <li>
          <a href={routeHash({ app: 'planner', view: 'my-day' })} aria-current={isCurrent('my-day') ? 'page' : undefined}>
            My Day{myDayCount > 0 && <span className="count">{myDayCount}</span>}
          </a>
        </li>
        <li>
          <a href="#/planner/important" aria-current={isCurrent('important') ? 'page' : undefined}>
            Important{importantCount > 0 && <span className="count">{importantCount}</span>}
          </a>
        </li>
        <li>
          <a href="#/planner/planned" aria-current={isCurrent('planned') ? 'page' : undefined}>
            Planned{plannedCount > 0 && <span className="count">{plannedCount}</span>}
          </a>
        </li>
      </ul>
      
      <h2>Lists</h2>
      <ul className="lists">
        {liveLists(data).map(list => {
          const tasks = listTasks(data, list.id)
          const count = openCount(tasks)
          const areaName = data.settings.extras && list.areaId 
            ? data.areas.find(area => area.id === list.areaId)?.name || ''
            : ''
          
          return (
            <li key={list.id}>
              <a 
                href={routeHash({ app: 'planner', view: 'list', id: list.id })} 
                aria-current={isCurrentList(list.id) ? 'page' : undefined}
              >
                {list.name}
                {data.settings.extras && areaName && <span className="area">{areaName}</span>}
                {count > 0 && <span className="count">{count}</span>}
              </a>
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
        {data.settings.extras && (
          <li><a href="#/planner/focus" aria-current={isCurrent('focus') ? 'page' : undefined}>Focus plans</a></li>
        )}
        <li><a href="#/planner/transfer" aria-current={isCurrent('transfer') ? 'page' : undefined}>Import and export</a></li>
        <li><a href="#/planner/summary" aria-current={isCurrent('summary') ? 'page' : undefined}>Summary</a></li>
        <li><a href="#/planner/settings" aria-current={isCurrent('settings') ? 'page' : undefined}>Settings</a></li>
        <li><a href="#/planner/guide" aria-current={isCurrent('guide') ? 'page' : undefined}>Guide</a></li>
        <li><a href="#/planner/how-it-works" aria-current={isCurrent('how-it-works') ? 'page' : undefined}>How it works</a></li>
        <li><a href="#/planner/for-ai" aria-current={isCurrent('for-ai') ? 'page' : undefined}>For AI assistants</a></li>
        <li><a href="#/" aria-current={isCurrent('apps') ? 'page' : undefined}>All apps</a></li>
      </ul>
    </nav>
  )
}
