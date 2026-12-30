import { useState, type JSX } from 'react'
import { WEEKDAYS, WEEKDAY_LABELS, type Exercise, type ExerciseData, type Plan, type Weekday } from './types.ts'
import type { PlanDraft } from './draft.ts'
import type { ItemInput } from './planItems.ts'
import { dayRows, versionDraft } from './planVersion.ts'
import { changeSets, copyDay, moveDay, planInputs, scaleTargets, swapExercise, targetsFromLogs } from './quickEdits.ts'

export interface QuickChangesProps {
  data: ExerciseData
  plan: Plan
  /** Every exercise, for the one to swap in (`liveExercises`). */
  exercises: Exercise[]
  /** Puts the changed exercises in this plan; true when it was saved. */
  onChange: (items: ItemInput[]) => boolean
  /** Saves them as a new plan that takes this one's place on the Today page; true when it was saved. */
  onSaveNew: (draft: PlanDraft) => boolean
}

const KINDS = {
  raise: 'Raise every target', lower: 'Lower every target', 'add-set': 'Add a set to every exercise', 'drop-set': 'Take a set off every exercise',
  'copy-day': 'Copy a day to another day', 'move-day': 'Move a day to another day', swap: 'Swap one exercise for another',
  logs: 'Set targets from what I last logged', same: 'Keep it the same, as a new plan for next week',
}
type Kind = keyof typeof KINDS

/** Changes to the whole plan with no AI: pick one, see what it does to each day, then make it or save it as a new plan. */
export function QuickChanges({ data, plan, exercises, onChange, onSaveNew }: QuickChangesProps): JSX.Element {
  const items = planInputs(data, plan)
  const used = exercises.filter((e) => items.some((i) => i.exerciseId === e.id))
  const days = WEEKDAYS.filter((d) => items.some((i) => i.day === d))
  const [kind, setKind] = useState<Kind>('raise')
  const [percent, setPercent] = useState('10')
  const [fromDay, setFromDay] = useState<Weekday | null>(null)
  const [toDay, setToDay] = useState<Weekday>('sat')
  const [fromId, setFromId] = useState<string | null>(null)
  const [toId, setToId] = useState('')
  const [before, setBefore] = useState<{ was: ItemInput[]; made: string } | null>(null)
  const [said, setSaid] = useState('')

  const day = fromDay !== null && days.includes(fromDay) ? fromDay : days[0]
  const swapped = used.find((e) => e.id === fromId)?.id ?? used[0]?.id ?? ''
  const amount = Number(percent.trim().replace(',', '.'))
  const amountOk = Number.isFinite(amount) && amount > 0 && amount <= (kind === 'lower' ? 90 : 100)
  const scales = kind === 'raise' || kind === 'lower'

  const changed = (): ItemInput[] => {
    switch (kind) {
      case 'raise': return amountOk ? scaleTargets(items, amount) : items
      case 'lower': return amountOk ? scaleTargets(items, -amount) : items
      case 'add-set': return changeSets(items, 1)
      case 'drop-set': return changeSets(items, -1)
      case 'copy-day': return copyDay(items, day, toDay)
      case 'move-day': return moveDay(items, day, toDay)
      case 'swap': return toId === '' ? items : swapExercise(data, items, swapped, toId)
      case 'logs': return targetsFromLogs(data, items)
      case 'same': return items
    }
  }
  const next = changed()
  const rows = dayRows(data, plan, next).filter((r) => r.kind !== 'same')
  // Undo puts the whole plan back, so it goes once anything else has changed the plan.
  const canUndo = before !== null && before.made === JSON.stringify(items)
  const canSave = rows.length > 0 || kind === 'same'
  const pick = (value: Kind) => { setKind(value); setSaid('') }
  const make = () => {
    if (!onChange(next)) return
    setBefore({ was: items, made: JSON.stringify(next) })
    setSaid('Plan changed.')
  }
  const undo = () => {
    if (before === null || !onChange(before.was)) return
    setBefore(null)
    setSaid('The plan is as it was.')
  }
  const saveNew = () => {
    const draft = versionDraft(data, plan, next, [...WEEKDAYS])
    if (draft !== null) onSaveNew(draft)
  }
  const dayBox = (id: string, label: string, value: Weekday, all: Weekday[], onPick: (d: Weekday) => void) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => { onPick(e.target.value as Weekday); setSaid('') }}>
        {all.map((d) => <option key={d} value={d}>{WEEKDAY_LABELS[d]}</option>)}
      </select>
    </div>
  )

  return (
    <details className="list-tools quick-changes">
      <summary>Quick changes</summary>
      {items.length === 0 ? <p className="empty">Add an exercise to the plan first.</p> : (
        <>
          <div className="field">
            <label htmlFor="quick-kind">What to change</label>
            <select id="quick-kind" value={kind} onChange={(e) => pick(e.target.value as Kind)}>
              {Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
          {scales && (
            <div className="field">
              <label htmlFor="quick-percent">By how much (%)</label>
              <input id="quick-percent" type="text" inputMode="decimal" autoComplete="off" value={percent} onChange={(e) => { setPercent(e.target.value); setSaid('') }} />
              {!amountOk && <p className="hint">{'Type a number from 1 to ' + (kind === 'lower' ? '90' : '100') + '.'}</p>}
            </div>
          )}
          {(kind === 'copy-day' || kind === 'move-day') && <>
            {dayBox('quick-from', 'From', day, days, setFromDay)}
            {dayBox('quick-to', 'To', toDay, WEEKDAYS, setToDay)}
          </>}
          {kind === 'swap' && <>
            <div className="field">
              <label htmlFor="quick-out">Take out</label>
              <select id="quick-out" value={swapped} onChange={(e) => { setFromId(e.target.value); setSaid('') }}>
                {used.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="quick-in">Put in</label>
              <select id="quick-in" value={toId} onChange={(e) => { setToId(e.target.value); setSaid('') }}>
                <option value="">Choose an exercise</option>
                {exercises.filter((e) => e.id !== swapped).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
          </>}
          {said !== '' ? (
            <>
              <p role="status">{said}</p>
              <div className="choices">
                {canUndo && <button type="button" className="secondary" onClick={undo}>Undo</button>}
                <button type="button" className="secondary" onClick={() => setSaid('')}>Make another change</button>
              </div>
            </>
          ) : (
            <>
              {rows.length > 0 && (
                <ul className="quick-preview" aria-label="What would change">
                  {rows.map((r) => (
                    <li key={r.id}>
                      <h3>{r.title}</h3>
                      {r.lines.map((line, i) => <p key={i} className={line.startsWith('Now: ') ? 'hint' : undefined}>{line}</p>)}
                    </li>
                  ))}
                </ul>
              )}
              {rows.length === 0 && kind !== 'same' && <p className="hint">{scales && amountOk ? 'Rounding leaves every target as it is. Try a bigger percentage.' : 'This changes nothing in the plan.'}</p>}
              <div className="choices">
                {rows.length > 0 && <button type="button" onClick={make}>Change this plan</button>}
                {canSave && <button type="button" className={kind === 'same' ? undefined : 'secondary'} onClick={saveNew}>Save as a new plan</button>}
              </div>
              {canSave && <p className="hint">{'A new plan is named as the next version' + (plan.active ? " and takes this one's place on the Today page" : '') + '. This plan stays as it is.'}</p>}
            </>
          )}
        </>
      )}
    </details>
  )
}
