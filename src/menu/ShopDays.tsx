import type { JSX } from 'react'
import { Stepper } from './Stepper.tsx'
import { MAX_SHOP_DAYS, type DateString } from './types.ts'

export interface ShopDaysProps {
  from: DateString
  days: number
  /** `rangeText(data, range)`. */
  summary: string
  /** True when they are not the usual days. */
  changed: boolean
  onChange: (from: DateString, days: number) => void
  onUsual: () => void
}

/** Which days the list covers, opened to change them for this shop only. */
export function ShopDays({ from, days, summary, changed, onChange, onUsual }: ShopDaysProps): JSX.Element {
  return (
    <div className="shop-days">
      <details>
        <summary>{summary}</summary>
        <div className="shop-days-form">
          <div className="field">
            <label htmlFor="shop-from">From</label>
            <input id="shop-from" type="date" value={from} onChange={(e) => onChange(e.target.value, days)} />
          </div>
          <div><span>Days to shop for</span> <Stepper label="Days to shop for" value={days} least={1} most={MAX_SHOP_DAYS} onChange={(n) => onChange(from, n)} /></div>
        </div>
      </details>
      {changed && <button type="button" className="secondary" onClick={onUsual}>Back to the usual days</button>}
    </div>
  )
}
