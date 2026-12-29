import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
import type { Area, ListColour, ListShow, ListSort, PlannerList, TaskLayout } from './types.ts'
import { LIST_SORTS } from './taskSort.ts'
import { LIST_COLOURS, listColour } from './listColours.ts'
import { listShow } from './listShow.ts'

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
  /** Saves how the list is sorted, null for the user's own order, and whether it runs the other way; Sort by shows only when this is given. */
  onSort?: (sort: ListSort | null, reverse: boolean) => void
  /** The Sort by choices after "My order"; the four plain sorts when left out. */
  sorts?: [ListSort, string][]
  /** Opens the page for selecting several tasks; its button shows only when this is given. */
  onSelect?: () => void
  /** Copies the list and its tasks still to do; Duplicate list shows only when this is given. */
  onDuplicate?: () => void
  /** Prints the list; Print list shows only when this is given. */
  onPrint?: () => void
  /** Downloads the list and its tasks as a file, or offers it to a phone's share sheet; its button shows only when this is given. */
  onExport?: () => void
  /** Saves the list's colour, null for none; Colour shows only when this is given. */
  onColour?: (colour: ListColour | null) => void
  /** Saves whether the list shows as a list or a grid; Show as shows only when this is given. */
  onShow?: (show: ListShow) => void
  /** The list's filters, shown first inside List options, so they fold away with it. */
  children?: ReactNode
}

export function ListTools(props: ListToolsProps): JSX.Element {
  const [name, setName] = useState(props.list.name)
  const [confirming, setConfirming] = useState(false)
  const [renamed, setRenamed] = useState(false)
  const [savedName, setSavedName] = useState(props.list.name)
  const [moved, setMoved] = useState<string | null>(null)
  const reverse = props.list.sortReverse === true

  const rename = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onRename(name.trim())) {
      setName(name.trim())
      setRenamed(true)
      setSavedName(name.trim())
    }
  }

  const handleLayoutChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    props.onLayout?.(e.target.value || null)
  }

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    props.onArea?.(value || null)
    const areaName = props.areas?.find(a => a.id === value)?.name
    setMoved(areaName ? `Moved to ${areaName}.` : 'Moved out of any area.')
  }

  return (
    <details className="list-tools">
      <summary>List options</summary>
      {props.children}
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
        {name !== savedName && <button type="button" className="secondary" onClick={() => setName(savedName)}>Cancel changes</button>}
      </form>
      {renamed && <p role="status">List renamed.</p>}
      {props.onShow !== undefined && (
        <fieldset className="choices">
          <legend>Show as</legend>
          <label className="check"><input type="radio" name="list-show" checked={listShow(props.list) === 'list'} onChange={() => props.onShow?.('list')} />List</label>
          <label className="check"><input type="radio" name="list-show" checked={listShow(props.list) === 'grid'} onChange={() => props.onShow?.('grid')} />Grid</label>
        </fieldset>
      )}
      {props.onSort !== undefined && (
        <div className="field">
          <label htmlFor="list-sort">Sort by</label>
          <select id="list-sort" value={props.list.sort ?? ''} onChange={(e) => props.onSort?.((e.target.value || null) as ListSort | null, reverse)}>
            <option value="">My order</option>
            {(props.sorts ?? LIST_SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      {props.onSort !== undefined && props.list.sort && (
        <div className="check">
          <input id="list-sort-reverse" type="checkbox" role="switch" checked={reverse}
            onChange={(e) => props.onSort?.(props.list.sort ?? null, e.target.checked)} />
          <label htmlFor="list-sort-reverse">Reverse order</label>
        </div>
      )}
      {props.onColour !== undefined && (
        <div className="field">
          <label htmlFor="list-colour">Colour</label>
          <select id="list-colour" value={listColour(props.list) ?? ''} onChange={(e) => props.onColour?.((e.target.value || null) as ListColour | null)}>
            <option value="">No colour</option>
            {LIST_COLOURS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      {props.layouts !== undefined && (
        <>
          {props.layouts.length === 0 ? (
            <p className="hint">Make task layouts in Planner's Settings to choose which fields this list's tasks show.</p>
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
            value={props.list.areaId ?? ''}
            onChange={handleAreaChange}
          >
            <option value="">No area</option>
            {props.areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
          {moved !== null && <p role="status">{moved}</p>}
        </div>
      )}
      {props.onSelect !== undefined && <button type="button" className="secondary select-open" onClick={props.onSelect}>Select tasks</button>}
      {props.onDuplicate !== undefined && <button type="button" className="secondary" onClick={props.onDuplicate}>Duplicate list</button>}
      {props.onPrint !== undefined && <button type="button" className="secondary" onClick={props.onPrint}>Print list</button>}
      {props.onExport !== undefined && <button type="button" className="secondary" onClick={props.onExport}>Export this list</button>}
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
