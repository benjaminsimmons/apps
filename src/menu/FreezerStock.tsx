import { useState, type FormEvent, type JSX } from 'react'
import { bestBy, portionsLeft } from './freezer.ts'
import { isPast, longDay } from './freezerRows.ts'
import type { Batch, DateString, FreezerItem } from './types.ts'

export interface FreezerStockProps {
  item: FreezerItem
  today: DateString
  onTake: () => void
  onPlan: () => void
  onCancel: () => void
  /** True when the batch was saved. */
  onMade: (portions: number, made: DateString) => boolean
  /** Corrects how many of a batch are left; 0 takes it out. */
  onCount: (made: DateString, left: number) => void
}

function BatchRow({ item, batch, today, onCount }: { item: FreezerItem; batch: Batch; today: DateString; onCount: (left: number) => void }): JSX.Element {
  const [left, setLeft] = useState(String(batch.left))
  const made = longDay(batch.made)
  return (
    <li>
      <span className="name">{'Made ' + made}</span>
      <span className="facts">{'Best by ' + longDay(bestBy(item, batch))}</span>
      {isPast(item, batch, today) && <span className="late-note">Past its best</span>}
      <label>Left <input type="number" inputMode="numeric" className="count-box" aria-label={'Portions left, made ' + made} value={left} onChange={(e) => setLeft(e.target.value)} /></label>
      <button type="button" className="secondary" aria-label={'Save the count, made ' + made} disabled={left.trim() === '' || Number(left) === batch.left} onClick={() => onCount(Number(left))}>Save</button>
      <button type="button" className="secondary" aria-label={'Remove this batch, made ' + made} onClick={() => onCount(0)}>Remove this batch</button>
    </li>
  )
}

/** How much of one snack or dessert is in the freezer, batch by batch, and the next batch. */
export function FreezerStock(props: FreezerStockProps): JSX.Element {
  const { item, today } = props
  const [portions, setPortions] = useState(String(item.makes))
  const [made, setMade] = useState(today)
  const [saved, setSaved] = useState(false)
  const left = portionsLeft(item)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setSaved(props.onMade(portions.trim() === '' ? NaN : Number(portions), made))
  }
  return (
    <>
      <h2>In the freezer</h2>
      <p>{left === 0 ? 'None left.' : left === 1 ? '1 portion left.' : left + ' portions left.'}{item.toMake === true && <> A batch is planned, and what it needs is on the <a href="#/menu/shopping">Shopping list</a>.</>}</p>
      {item.batches.length > 0 && (
        <ul className="ingredients">
          {item.batches.map((b) => <BatchRow key={b.made + b.left} item={item} batch={b} today={today} onCount={(n) => props.onCount(b.made, n)} />)}
        </ul>
      )}
      <div className="freezer-buttons">
        <button type="button" className="secondary" disabled={left === 0} onClick={props.onTake}>Take one</button>
        {item.toMake === true
          ? <button type="button" className="secondary" onClick={props.onCancel}>Cancel the batch</button>
          : <button type="button" className="secondary" onClick={props.onPlan}>Plan a batch</button>}
      </div>
      <h2>I made a batch</h2>
      <form className="extra-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="batch-portions">Portions put in the freezer</label>
          <input id="batch-portions" type="number" inputMode="numeric" value={portions} onChange={(e) => { setPortions(e.target.value); setSaved(false) }} />
        </div>
        <div className="field">
          <label htmlFor="batch-made">Made on</label>
          <input id="batch-made" type="date" max={today} value={made} onChange={(e) => { setMade(e.target.value); setSaved(false) }} />
        </div>
        <button type="submit">Add to the freezer</button>
      </form>
      {saved && <p role="status">Added to the freezer.</p>}
    </>
  )
}
