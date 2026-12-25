import { useState, type DragEvent, type JSX } from 'react'
import type { Condition, PlannerData, SavedSearch, SearchDone, Task } from './types.ts'
import { conditionProblem, liveSearches, runSearch, searchFields } from './query.ts'
import { addCondition, moveCondition, newCondition, removeCondition, setCondition, stepCondition, type At } from './searchDraft.ts'
import { layouts } from './layouts.ts'
import { ConditionRow } from './ConditionRow.tsx'
import { SearchGrid } from './SearchGrid.tsx'
import type { SearchActions } from './searchActions.ts'
import { SelectTasks, type SelectActions } from './SelectTasks.tsx'
import type { TaskChanges } from './tasks.ts'
import { liveFields } from './customFields.ts'

type Draft = Pick<SavedSearch, 'done' | 'groups' | 'show' | 'layoutId'>
const EMPTY: Draft = { done: 'open', groups: [], show: 'list', layoutId: null }
const DONE: { value: SearchDone; label: string }[] = [{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'Open and done' }]

export interface AdvancedSearchViewProps {
  data: PlannerData
  actions: SearchActions
  newId: () => string
  onOpen: (taskId: string) => void
  /** Draws the results as Planner's usual task list. */
  renderList: (tasks: Task[]) => JSX.Element
  /** What can be done to results ticked after pressing Select; the Select button shows only when this is given. */
  select?: SelectActions
  /** Saves a change made in a grid cell; when given, the grid's cells are edited in place. */
  onSave?: (taskId: string, changes: TaskChanges) => boolean
  /** The conditions the page starts with, such as the words typed and the list searched from; none when left out. */
  start?: Condition[][]
}

/** Search by conditions on any field, in AND groups joined by OR, and save searches to use again. */
export function AdvancedSearchView(props: AdvancedSearchViewProps): JSX.Element {
  const { data, actions, start } = props
  const [draft, setDraft] = useState<Draft>(() => ({ ...EMPTY, groups: start ?? [] }))
  const [savedId, setSavedId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [dragging, setDragging] = useState<At | null>(null)
  const [selecting, setSelecting] = useState(false)
  const fields = searchFields(data)
  const saved = liveSearches(data)
  const current = saved.find((s) => s.id === savedId) ?? null
  const groups: Condition[][] = draft.groups.length === 0 ? [[]] : draft.groups
  const last = draft.groups.length - 1
  const tasks = runSearch(data, draft)
  const change = (part: Partial<Draft>) => { setDraft({ ...draft, ...part }); setNote('') }
  const setGroups = (next: Condition[][]) => change({ groups: next })
  const unsaved = current === null ? draft.groups.length > 0
    : JSON.stringify(draft) !== JSON.stringify({ done: current.done, groups: current.groups, show: current.show ?? 'list', layoutId: current.layoutId ?? null })
  const pick = (id: string, ask = true) => {
    if (ask && unsaved && !window.confirm('Your changes to this search are not saved. Leave them?')) return
    const s = saved.find((x) => x.id === id)
    setSavedId(s?.id ?? null)
    setName(s?.name ?? '')
    setNote('')
    setDraft(s === undefined ? EMPTY : { done: s.done, groups: s.groups, show: s.show ?? 'list', layoutId: s.layoutId ?? null })
  }
  const drop = (to: At) => (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragging !== null) setGroups(moveCondition(draft.groups, dragging, to))
    setDragging(null)
  }
  const over = (e: DragEvent) => { if (dragging !== null) e.preventDefault() }
  if (selecting && props.select !== undefined) {
    return <SelectTasks {...props.select} title="Select search results" tasks={tasks} customFields={liveFields(data)} onDone={() => setSelecting(false)} />
  }
  const nameBox = <><label htmlFor="search-name">Name</label><input id="search-name" type="text" autoComplete="off" value={name} onChange={(e) => { setName(e.target.value); setNote('') }} /></>

  return (
    <section className="advanced-search" aria-labelledby="advanced-search-title">
      <h1 id="advanced-search-title">Advanced search</h1>
      <div className="field">
        <label htmlFor="saved-search">Saved</label>
        <select id="saved-search" value={current?.id ?? ''} onChange={(e) => pick(e.target.value)}>
          <option value="">New search</option>
          {saved.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="search-done">Done</label>
        <select id="search-done" value={draft.done} onChange={(e) => change({ done: e.target.value as SearchDone })}>
          {DONE.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </div>
      {groups.map((g, gi) => (
        <fieldset key={gi} className="search-group" onDragOver={over} onDrop={drop({ group: gi, index: g.length })}>
          <legend>{gi === 0 ? 'Match all of these' : 'Or match all of these'}</legend>
          {g.length > 0 && (
            <ul className="areas">
              {g.map((c, i) => (
                <ConditionRow key={c.id} condition={c} fields={fields} problem={conditionProblem(data, c, fields)}
                  canUp={gi > 0 || i > 0} canDown={gi < last || i < g.length - 1}
                  drag={{ draggable: true, className: dragging?.group === gi && dragging.index === i ? 'dragging' : '', onDragStart: (e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.id); setDragging({ group: gi, index: i }) }, onDragOver: over, onDrop: drop({ group: gi, index: i }), onDragEnd: () => setDragging(null) }}
                  onChange={(next) => setGroups(setCondition(draft.groups, { group: gi, index: i }, next))}
                  onRemove={() => setGroups(removeCondition(draft.groups, { group: gi, index: i }))}
                  onUp={() => setGroups(stepCondition(draft.groups, { group: gi, index: i }, -1))}
                  onDown={() => setGroups(stepCondition(draft.groups, { group: gi, index: i }, 1))} />
              ))}
            </ul>
          )}
          <button type="button" className="secondary" onClick={() => setGroups(addCondition(draft.groups, gi, newCondition(fields[0], props.newId())))}>Add condition</button>
        </fieldset>
      ))}
      {draft.groups.length > 0 && <button type="button" className="secondary" onClick={() => setGroups(addCondition(draft.groups, draft.groups.length, newCondition(fields[0], props.newId())))}>Add OR group</button>}
      <fieldset className="choices">
        <legend>Show as</legend>
        <label className="check"><input type="radio" name="search-show" checked={draft.show !== 'grid'} onChange={() => change({ show: 'list' })} />List</label>
        <label className="check"><input type="radio" name="search-show" checked={draft.show === 'grid'} onChange={() => change({ show: 'grid' })} />Grid</label>
      </fieldset>
      {draft.show === 'grid' && (
        <div className="field">
          <label htmlFor="search-layout">Grid fields from layout</label>
          <select id="search-layout" value={draft.layoutId ?? ''} onChange={(e) => change({ layoutId: e.target.value === '' ? null : e.target.value })}>
            <option value="">All fields</option>
            {layouts(data).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      )}
      {current === null ? (
        <form className="field-edit" onSubmit={(e) => {
          e.preventDefault()
          const id = props.newId()
          if (actions.addSearch({ name, ...draft }, id)) { setSavedId(id); setNote('Search saved.') }
        }}>
          {nameBox}
          <button type="submit">Save search</button>
        </form>
      ) : (
        <>
          <button type="button" onClick={() => { if (actions.editSearch(current.id, draft)) setNote('Changes saved.') }}>Save changes</button>
          <form className="field-edit" onSubmit={(e) => { e.preventDefault(); if (actions.editSearch(current.id, { name })) setNote('Search renamed.') }}>
            {nameBox}
            <button type="submit" className="secondary">Rename</button>
          </form>
          <button type="button" className="danger" onClick={() => { if (actions.deleteSearch(current.id)) { pick('', false); setNote('Search deleted.') } }}>Delete search</button>
        </>
      )}
      {note !== '' && <p role="status">{note}</p>}
      {props.select !== undefined && tasks.length > 0 && <button type="button" className="secondary select-open" onClick={() => setSelecting(true)}>Select</button>}
      {draft.show === 'grid' ? <SearchGrid data={data} tasks={tasks} layoutId={draft.layoutId} onOpen={props.onOpen} onSave={props.onSave} /> : props.renderList(tasks)}
    </section>
  )
}
