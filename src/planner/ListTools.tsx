import { useState } from 'react'
import type { JSX } from 'react'
import type { PlannerList } from './types.ts'

export interface ListToolsProps {
  list: PlannerList & { layoutId?: string }
  onRename: (name: string) => boolean
  onDelete: () => void
  /** The task layouts to choose from; the layout picker shows only when this is given. */
  layouts?: { id: string; name: string }[]
  onLayout?: (layoutId: string | null) => void
}

export function ListTools(props: ListToolsProps): JSX.Element {
  const [name, setName] = useState(props.list.name)
  const [confirming, setConfirming] = useState(false)
  const [renamed, setRenamed] = useState(false)

  const rename = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onRename(name.trim())) {
      setName(name.trim())
      setRenamed(true)
    }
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
                onChange={(e) => props.onLayout?.(e.target.value || null)}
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
