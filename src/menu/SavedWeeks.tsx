import { useState, type FormEvent, type JSX } from 'react'
import type { SavedWeekActions } from './savedWeekActions.ts'
import { ofWeek } from './plans.ts'
import type { SavedWeekRow } from './savedWeeks.ts'

export interface SavedWeeksProps {
  /** `savedWeekRows(data)`. */
  rows: SavedWeekRow[]
  /** True when any meal is picked this week. */
  picked: boolean
  /** The week being picked, such as `next week`; this week when not given. */
  week?: string
  actions: SavedWeekActions
}

function NameForm(props: { id: string; label: string; start: string; button: string; onSave: (name: string) => boolean }): JSX.Element {
  const [name, setName] = useState(props.start)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave(name)) setName(props.start)
  }
  return (
    <form className="list-rename" onSubmit={submit}>
      <div className="field grow">
        <label htmlFor={props.id}>{props.label}</label>
        <input id={props.id} type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <button type="submit">{props.button}</button>
    </form>
  )
}

/** On Pick meals: the weeks kept under a name, to pick again, and a box to keep this one. Open while nothing is picked yet. */
export function SavedWeeks({ rows, picked, week = 'this week', actions }: SavedWeeksProps): JSX.Element {
  const [changing, setChanging] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const [startOpen] = useState(!picked && rows.length > 0)
  const say = (ok: boolean, text: string) => { setSaid(ok ? text : ''); return ok }
  const use = (row: SavedWeekRow) => {
    if (picked && !window.confirm('Put the meals of "' + row.name + '" in ' + week + ', in place of the ones picked?')) return
    say(actions.pick(row.id), '"' + row.name + '" is picked. You can still change any meal; the saved week stays as it is.')
  }
  return (
    <details className="list-tools" open={startOpen}>
      <summary>{rows.length === 0 ? 'Saved weeks' : 'Saved weeks (' + rows.length + ')'}</summary>
      {rows.length === 0 && <p>Save a week you like, and pick all its meals again another time.</p>}
      {rows.length > 0 && (
        <ul className="saved-weeks">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="saved-week">
                <span className="grow"><strong>{row.name}</strong> <span className="hint">{row.line}</span></span>
                <button type="button" aria-label={'Use ' + row.name + ' for ' + week} onClick={() => use(row)}>Use</button>
                <button type="button" className="secondary" aria-expanded={changing === row.id} aria-label={'Change ' + row.name} onClick={() => setChanging(changing === row.id ? null : row.id)}>Change</button>
              </div>
              {row.leftOut.length > 0 && <p className="hint">{'Left out, as no longer in use: ' + row.leftOut.join(', ') + '.'}</p>}
              {row.tooMany !== '' && <p className="hint">{row.tooMany}</p>}
              {changing === row.id && (
                <div className="saved-week-change">
                  <NameForm id={'saved-week-' + row.id} label="Name" start={row.name} button="Rename"
                    onSave={(name) => { const ok = say(actions.rename(row.id, name), 'Renamed.'); if (ok) setChanging(null); return ok }} />
                  <div className="list-delete">
                    {picked && <button type="button" className="secondary" onClick={() => {
                      if (window.confirm('Replace the meals in "' + row.name + '" with the ones picked for ' + week + '?') && say(actions.update(row.id), '"' + row.name + '" now has ' + ofWeek(week, 'meals') + '.')) setChanging(null)
                    }}>{'Replace with ' + ofWeek(week, 'meals')}</button>}
                    <button type="button" className="danger" onClick={() => {
                      if (window.confirm('Delete the saved week "' + row.name + '"? Its meals are kept.')) say(actions.remove(row.id), 'Deleted "' + row.name + '".')
                    }}>{'Delete ' + row.name}</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {picked
        ? <NameForm id="save-week-name" label={'Save ' + ofWeek(week, 'meals') + ' as'} start="" button="Save week" onSave={(name) => say(actions.save(name), 'Saved "' + name.trim() + '".')} />
        : rows.length === 0 && <p>Pick some meals first; then you can save them here.</p>}
      {said !== '' && <p role="status">{said}</p>}
    </details>
  )
}
