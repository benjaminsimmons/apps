# menu DatesView.tsx

**File:** `src/menu/DatesView.tsx`
**Tests:** `tests/menu-DatesView.test.tsx`
**Depends on:** `src/shared/dates.ts`, `src/menu/match.ts`, `src/menu/phrase.ts`, `src/menu/speech.ts`, `src/menu/week.ts`, `src/menu/views.ts`, `src/menu/SpeakDates.tsx`

## Purpose
The best-before dates page, used after shopping: speak or type the dates, each is matched to this week's
ingredients and saved, any the app could not match are offered with a choice of ingredient, and every
ingredient's date can be set or corrected by hand.

## Interface
```ts
import type { JSX } from 'react'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from './speech.ts'
import type { DateEntry } from './week.ts'
import type { WeekItem } from './views.ts'
import type { DateString } from './types.ts'

export interface DatesViewProps {
  /** `weekItems(data)`. */
  items: WeekItem[]
  listener: Listener | null
  readWithAi: ((text: string) => Promise<SpokenDate[]>) | null
  today: DateString
  /** Saves the dates. True when they were saved. */
  onRecord: (entries: DateEntry[]) => boolean
}

export function DatesView(props: DatesViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Best-before dates`.
- **no-week**: with no items, only a `<p className="empty">` holding `No meals picked yet, so there is nothing to match the dates to. ` then `<a href="#/menu/pick">Pick this week's meals</a>` follows.
- **intro**: otherwise a `<p className="subtitle">` reading `After shopping, open the fridge and read out each food and its best-before date. Each one is matched to this week's food, and the week is put in order so food is eaten before its date.`, then `<SpeakDates listener={…} readWithAi={…} today={…} onRead={onRead} />`.
- **match**: `onRead(found)` matches each found item with `matchItem(item, props.items.map((i) => i.key))`. The matched ones are saved together with one call `onRecord(entries)`, each entry `{ key, date }`; when there are none, `onRecord` is not called.
- **saved**: when that call returns true, `<p role="status">` (straight after `SpeakDates`) reads `Saved: ` + each matched item as its week item's `name` + ` ` + `dayLabel(date)`, joined with `, `, + `.` Example: `Saved: Beef mince Fri 1 Jan, Chicken thighs Sat 2 Jan.` A new read replaces it.
- **unmatched**: the found items that did not match replace the list of unmatched ones. While it is not empty, a `<div className="unmatched">` follows with `<h2>` reading `Which food is this?` and a `<ul>` with one `<li>` per unmatched item holding a visible `<label htmlFor={'unmatched-' + n}>` reading the item + `, ` + `dayLabel(date)` (`n` its position in the list), a `<select id={'unmatched-' + n}>` with a first `<option value="">` reading `Choose a food` and then one `<option value={item.key}>` per week item showing its name, a `type="button"` button `Save` that, when a food is chosen, calls `onRecord([{ key: chosen, date }])` and on true takes the row away, and a `type="button"` button `Skip` with `className="secondary"` that takes the row away.
- **by-hand**: last, `<h2>` reading `This week's food`, then `<ul className="date-items">` with one `<li>` per week item, in order, holding a visible `<label htmlFor={'bb-' + n}>` with its name and `<input id={'bb-' + n} type="date">` whose value is its `date`; changing it calls `onRecord([{ key: item.key, date: newValue }])` (an empty value removes the date).

## Shape
```tsx
import { useState, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import { matchItem } from './match.ts'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from './speech.ts'
import type { DateEntry } from './week.ts'
import type { WeekItem } from './views.ts'
import type { DateString } from './types.ts'
import { SpeakDates } from './SpeakDates.tsx'

interface Unmatched { item: string; date: DateString; choice: string }

const [saved, setSaved] = useState('')
const [unmatched, setUnmatched] = useState<Unmatched[]>([])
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
  setUnmatched(missed)
  setSaved('')
  if (entries.length > 0 && props.onRecord(entries)) {
    setSaved('Saved: ' + entries.map((e) => nameOf(e.key) + ' ' + dayLabel(e.date)).join(', ') + '.')
  }
}
const choose = (n: number, choice: string) => setUnmatched(unmatched.map((u, i) => (i === n ? { ...u, choice } : u)))
const drop = (n: number) => setUnmatched(unmatched.filter((_, i) => i !== n))
const saveOne = (n: number) => {
  const u = unmatched[n]
  if (u.choice !== '' && props.onRecord([{ key: u.choice, date: u.date }])) drop(n)
}
```
The page, top to bottom, when there are items:
```tsx
<section aria-labelledby="view-title">
  <h1 id="view-title">Best-before dates</h1>
  <p className="subtitle">After shopping, open the fridge …</p>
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
  <h2>This week's food</h2>
  <ul className="date-items">
    {props.items.map((i, n) => (
      <li key={i.key}>
        <label htmlFor={'bb-' + n}>{i.name}</label>
        <input id={'bb-' + n} type="date" value={i.date} onChange={(e) => { props.onRecord([{ key: i.key, date: e.target.value }]) }} />
      </li>
    ))}
  </ul>
</section>
```

## Out of scope
Reading the words (`SpeakDates` does that), putting the week in order (`recordDates` does that).
