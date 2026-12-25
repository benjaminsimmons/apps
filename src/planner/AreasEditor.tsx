import { useState } from 'react'
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import { liveLists } from './views.ts'
import { liveAreas } from './focus.ts'
import { useDragOrder } from './useDragOrder.ts'

export interface AreasEditorProps {
  data: PlannerData
  onAddArea: (name: string) => boolean
  onDeleteArea: (areaId: string) => void
  onListArea: (listId: string, areaId: string | null) => void
  /** Archives an area (`on` true) or brings it back (`on` false). */
  onArchiveArea: (areaId: string, on: boolean) => void
  /** Renames an area; true when the new name was saved. */
  onRenameArea: (areaId: string, name: string) => boolean
  /** Saves a new order for the areas, every live area's id once. */
  onOrderAreas: (ids: string[]) => void
  /** True when the setting "Show move up and down buttons" is on. */
  moveButtons?: boolean
}

export function AreasEditor(props: AreasEditorProps): JSX.Element {
  const [newAreaName, setNewAreaName] = useState('')
  const [renameStatus, setRenameStatus] = useState(false)
  const [changed, setChanged] = useState<string[]>([])
  const unchange = (areaId: string) => { setChanged((old) => old.filter((id) => id !== areaId)) }
  
  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onAddArea(newAreaName)) {
      setNewAreaName('')
    }
  }
  
  const ids = liveAreas(props.data).map((area) => area.id)
  const dragOrder = useDragOrder(ids, props.onOrderAreas, 'area')
  
  return (
    <section aria-labelledby="areas-title">
      <h3 id="areas-title">Areas</h3>
      <p>Group your lists, for example Home and Work. Tick Archived to fold an area's lists away at the bottom of the menu; their tasks then show only on their own list's page.</p>
      
      <ul className="areas">
        {liveAreas(props.data).map((area) => (
          <li 
            key={`${area.id}:${area.name}`}
            {...dragOrder.rowProps(area.id)}
            className={dragOrder.over === area.id && dragOrder.dragging !== area.id ? 'drop-target' : ''}
          >
            <form 
              className="area-rename"
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.target as HTMLFormElement)
                const newName = formData.get('name') as string
                if (props.onRenameArea(area.id, newName)) {
                  setRenameStatus(true)
                  unchange(area.id)
                }
              }}
              onReset={() => unchange(area.id)}
            >
              <input
                type="text"
                name="name"
                autoComplete="off"
                defaultValue={area.name}
                aria-label={'Area name: ' + area.name}
                onChange={(e) => {
                  unchange(area.id)
                  if (e.target.value !== area.name) setChanged((old) => [...old, area.id])
                }}
              />
              <button 
                type="submit" 
                className="secondary" 
                aria-label={'Rename area: ' + area.name}
              >
                Rename
              </button>
              {changed.includes(area.id) && (
                <button type="reset" className="secondary" aria-label={'Cancel changes: ' + area.name}>Cancel changes</button>
              )}
            </form>
            
            <label className="archived">
              <input
                type="checkbox"
                checked={area.archived === true}
                aria-label={'Archived: ' + area.name}
                onChange={(e) => { props.onArchiveArea(area.id, e.target.checked) }}
              />
              Archived
            </label>
            
            <button
              type="button"
              className="danger"
              aria-label={`Delete area: ${area.name}`}
              onClick={() => props.onDeleteArea(area.id)}
            >
              Delete
            </button>
            
            {props.moveButtons && (
              <>
                {ids.indexOf(area.id) > 0 && (
                  <button
                    type="button"
                    className="secondary"
                    aria-label={'Move up: ' + area.name}
                    onClick={() => {
                      const newOrder = [...ids]
                      const index = newOrder.indexOf(area.id)
                      ;[newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]]
                      props.onOrderAreas(newOrder)
                    }}
                  >
                    ↑
                  </button>
                )}
                {ids.indexOf(area.id) < ids.length - 1 && (
                  <button
                    type="button"
                    className="secondary"
                    aria-label={'Move down: ' + area.name}
                    onClick={() => {
                      const newOrder = [...ids]
                      const index = newOrder.indexOf(area.id)
                      ;[newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]]
                      props.onOrderAreas(newOrder)
                    }}
                  >
                    ↓
                  </button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      
      {renameStatus && (
        <p role="status">Area renamed.</p>
      )}
      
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
      {liveLists(props.data).map((list) => (
        <div key={list.id}>
          <label htmlFor={'area-' + list.id}>{list.name}</label>
          <select
            id={'area-' + list.id}
            value={list.areaId ?? ''}
            onChange={(e) => props.onListArea(list.id, e.target.value || null)}
          >
            <option value="">No area</option>
            {liveAreas(props.data).map((area) => (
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
