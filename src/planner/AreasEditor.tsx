import { useState } from 'react'
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import { liveLists } from './views.ts'

export interface AreasEditorProps {
  data: PlannerData
  onAddArea: (name: string) => boolean
  onDeleteArea: (areaId: string) => void
  onListArea: (listId: string, areaId: string | null) => void
}

export function AreasEditor(props: AreasEditorProps): JSX.Element {
  const [newAreaName, setNewAreaName] = useState('')
  
  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onAddArea(newAreaName)) {
      setNewAreaName('')
    }
  }
  
  const liveAreas = props.data.areas.filter(area => !area.deleted)
  
  return (
    <section aria-labelledby="areas-title">
      <h3 id="areas-title">Areas</h3>
      <p>Group your lists, for example Home and Work.</p>
      
      <ul className="areas">
        {liveAreas.map(area => (
          <li key={area.id}>
            {area.name}
            <button
              type="button"
              aria-label={`Delete area: ${area.name}`}
              onClick={() => props.onDeleteArea(area.id)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      
      <form onSubmit={handleAddArea}>
        <label htmlFor="new-area">New area</label>
        <input 
          id="new-area" 
          type="text" 
          autoComplete="off"
          value={newAreaName}
          onChange={(e) => setNewAreaName(e.target.value)}
        />
        <button type="submit">Add area</button>
      </form>
      
      <h3>Which area each list is in</h3>
      {liveLists(props.data).map(list => (
        <div key={list.id}>
          <label htmlFor={'area-' + list.id}>{list.name}</label>
          <select
            id={'area-' + list.id}
            value={list.areaId ?? ''}
            onChange={(e) => props.onListArea(list.id, e.target.value || null)}
          >
            <option value="">No area</option>
            {liveAreas.map(area => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </div>
      ))}
    </section>
  )
}
