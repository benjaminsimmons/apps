import { useState } from 'react'
import type { JSX } from 'react'
import type { Area, PlannerList, TaskLayout } from './types.ts'

export interface ListToolsProps {
  list: PlannerList
  onRename: (name: string) => boolean
  onDelete: () => void
  /** The task layouts to choose from; the layout picker shows only when this is given. */
  layouts?: TaskLayout[]
  onLayout?: (layoutId: string | null) => void
  /** The areas to move the list to, in order; the area picker shows only when this is given and not empty. */
  areas?: Area[]
  onArea?: (areaId: string | null) => void
}

export function ListTools(props: ListToolsProps): JSX.Element {
  const [name, setName] = useState(props.list.name)
  const [confirming, setConfirming] = useState(false)
  const [renamed, setRenamed] = useState(false)
  const [selectedAreaId, setSelectedAreaId] = useState(props.list.areaId)

  const rename = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onRename(name.trim())) {
      setName(name.trim())
      setRenamed(true)
    }
  }

  const handleLayoutChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    props.onLayout?.(e.target.value || null)
  }

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    props.onArea?.(value || null)
    setSelectedAreaId(value || null)
  }

  return (
    <details className="list-tools">
      <summary>List options</summary>
      <form className="list-rename" onSubmit={rename}>
        <div className="field grow">
          <label htmlFor="list-name">List name</label>
          <input
            id="list-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button type="submit">Rename</button>
      </form>
      {renamed && <p role="status">List renamed.</p>}
      {props.layouts !== undefined && (
        <>
          {props.layouts.length === 0 ? (
            <p className="hint">Make task layouts in Settings to choose which fields this list's tasks show.</p>
          ) : (
            <div className="field">
              <label htmlFor="list-layout">Task layout</label>
              <select
                id="list-layout"
                value={props.list.layoutId ?? ''}
                onChange={handleLayoutChange}
              >
                <option value="">All fields</option>
                {props.layouts.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}
      {props.areas !== undefined && props.areas.length > 0 && (
        <div className="field">
          <label htmlFor="list-area">Move to area</label>
          <select
            id="list-area"
            value={selectedAreaId ?? ''}
            onChange={handleAreaChange}
          >
            <option value="">No area</option>
            {props.areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {selectedAreaId !== props.list.areaId && props.areas && (
        <p role="status">
          {selectedAreaId ? `Moved to ${props.areas.find(a => a.id === selectedAreaId)?.name}.` : 'Moved out of any area.'}
        </p>
      )}
      <div className="list-delete">
        {confirming ? (
          <>
            <p>This deletes the list and all its tasks.</p>
            <button type="button" className="danger" onClick={props.onDelete}>Yes, delete this list</button>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete list</button>
        )}
      </div>
    </details>
  )
}
