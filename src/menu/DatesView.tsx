import { useState, type JSX, type ReactNode } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { ofWeek } from './plans.ts'
import { matchItem } from './match.ts'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from '../shared/speech.ts'
import type { DateEntry } from './week.ts'
import type { WeekItem } from './views.ts'
import type { DateString } from './types.ts'
import { SpeakDates } from './SpeakDates.tsx'

interface Unmatched {
  item: string
  date: DateString
  choice: string
}

export interface DatesViewProps {
  /** `weekItems(data)`. */
  items: WeekItem[]
  /** True when meals are picked but none of their food goes off soon. */
  nothingToCheck?: boolean
  listener: Listener | null
  readWithAi: ((text: string) => Promise<SpokenDate[]>) | null
  today: DateString
  /** The week inside a sentence, `planPhrase`; `this week` when not given. */
  week?: string
  /** The week's id. */
  plan?: string
  /** The row of weeks. */
  plans?: ReactNode
  /** Saves the dates. True when they were saved. */
  onRecord: (entries: DateEntry[]) => boolean
}

export const CHANGE_WHICH = 'To add a food or leave one out, open its meal, press "Change" beside it, and tick or untick "Check its best-before date".'

export function DatesView(props: DatesViewProps): JSX.Element {
  const { week = 'this week', plan = '' } = props
  /** What was read, for the week it was read for, so it goes when another is chosen. */
  const [told, setTold] = useState<{ plan: string; saved: string; unmatched: Unmatched[] }>({ plan, saved: '', unmatched: [] })
  const { saved, unmatched } = told.plan === plan ? told : { saved: '', unmatched: [] }
  const setUnmatched = (next: Unmatched[]) => setTold({ plan, saved, unmatched: next })
  
  const nameOf = (key: string): string => props.items.find((i) => i.key === key)?.name ?? key
  
  const onRead = (found: SpokenDate[]) => {
    const keys = props.items.map((i) => i.key)
    const entries: DateEntry[] = []
    const missed: Unmatched[] = []
    for (const f of found) {
      const key = matchItem(f.item, keys)
      if (key === null) missed.push({ item: f.item, date: f.date, choice: '' })
      else entries.push({ key, date: f.date })
    }
    const done = entries.length > 0 && props.onRecord(entries)
    setTold({ plan, unmatched: missed, saved: done ? 'Saved: ' + entries.map((e) => nameOf(e.key) + ' ' + dayLabel(e.date)).join(', ') + '.' : '' })
  }
  
  const choose = (n: number, choice: string) => setUnmatched(unmatched.map((u, i) => (i === n ? { ...u, choice } : u)))
  
  const drop = (n: number) => setUnmatched(unmatched.filter((_, i) => i !== n))
  
  const saveOne = (n: number) => {
    const u = unmatched[n]
    if (u.choice !== '' && props.onRecord([{ key: u.choice, date: u.date }])) drop(n)
  }
  
  if (props.nothingToCheck === true) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Best-before dates</h1>
        {props.plans}
        <p className="empty">{'None of ' + ofWeek(week, 'food')} goes off within the week, so there are no dates to check. {CHANGE_WHICH}</p>
      </section>
    )
  }

  if (props.items.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Best-before dates</h1>
        {props.plans}
        <p className="empty">No meals picked yet, so there is nothing to match the dates to. <a href="#/menu/pick">{'Pick ' + ofWeek(week, 'meals')}</a></p>
      </section>
    )
  }
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Best-before dates</h1>
        {props.plans}
      <p className="subtitle">After shopping, open the fridge and read out each food and its best-before date. Each one is matched to {ofWeek(week, 'food')}, and the week is put in order so food is eaten before its date.</p>
      <SpeakDates listener={props.listener} readWithAi={props.readWithAi} today={props.today} onRead={onRead} />
      {saved !== '' && <p role="status">{saved}</p>}
      {unmatched.length > 0 && (
        <div className="unmatched">
          <h2>Which food is this?</h2>
          <ul>
            {unmatched.map((u, n) => (
              <li key={String(n) + u.item}>
                <label htmlFor={'unmatched-' + n}>{u.item + ', ' + dayLabel(u.date)}</label>
                <select id={'unmatched-' + n} value={u.choice} onChange={(e) => choose(n, e.target.value)}>
                  <option value="">Choose a food</option>
                  {props.items.map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}
                </select>
                <button type="button" onClick={() => saveOne(n)}>Save</button>
                <button type="button" className="secondary" onClick={() => drop(n)}>Skip</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <h2>{ofWeek(week, 'food').replace(/^./, (c) => c.toUpperCase())}</h2>
      <p className="hint">Only food that goes off within the week is here. {CHANGE_WHICH}</p>
      <ul className="date-items">
        {props.items.map((i, n) => (
          <li key={i.key}>
            <label htmlFor={'bb-' + n}>{i.name}</label>
            <input id={'bb-' + n} type="date" value={i.date} onChange={(e) => { props.onRecord([{ key: i.key, date: e.target.value }]) }} />
          </li>
        ))}
      </ul>
    </section>
  )
}
