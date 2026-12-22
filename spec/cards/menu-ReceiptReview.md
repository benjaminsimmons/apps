# menu ReceiptReview.tsx

**File:** `src/menu/ReceiptReview.tsx`
**Tests:** `tests/menu-ReceiptReview.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/receipt.ts` (types)

## Purpose
The review screen before anything from a receipt is saved ("Menu planner: scan a supermarket receipt to load ingredients"): the shop, and each line's name and what to do with it.

## Interface
```ts
export interface ReceiptReviewProps {
  shop: string
  rows: ReceiptRow[]
  shops: string[]
  toBuy: { key: string; name: string }[]
  onSave: (rows: ReceiptRow[], shop: string) => boolean
  onBack: () => void
}
export function ReceiptReview(props: ReceiptReviewProps): JSX.Element
```

## Rules
- **heading**: a `<form className="receipt-review">` starting `<h2>Check what was read</h2>` and a `<p>` reading `Choose what to do with each line and fix any names. Nothing is saved until you press "Save these".`
- **shop**: a `.field` with `<label htmlFor="receipt-shop">Shop</label>` and `<input id="receipt-shop" list="receipt-shops">` starting at `shop`, then `<datalist id="receipt-shops">` with an option per shop.
- **rows**: `<ol className="receipt-rows">`, one `<li>` per row (n from 1): a `.field grow` with label `Line n` and a text box (`receipt-name-<i>`) holding the name; a `.field` with label `What to do with line n` and a select (`receipt-use-<i>`) offering `Tick off: <name>` per `toBuy` item (value `have:<key>`), `Save as a new extra item` (`extra`) and `Leave it out` (`skip`), set from the row's use; and, only for `extra`, a `.field` with label `Aisle for line n` and a select (`receipt-aisle-<i>`) of `AISLES` by `AISLE_LABELS`. Choosing `extra` keeps the row's aisle, else starts at `other`.
- **save**: `<div className="actions">` with `<button type="submit">Save these</button>`, which calls `onSave(rows, shop)` with the edited values, and a `secondary` `Start again` calling `onBack()`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle } from './types.ts'
import type { ReceiptRow, ReceiptUse } from './receipt.ts'

export interface ReceiptReviewProps {
  /** The shop read off the receipt; `''` when not known. */
  shop: string
  /** One row per line read, with a first guess at what to do with it. */
  rows: ReceiptRow[]
  /** The shop list, offered in the Shop box. */
  shops: string[]
  /** The things still to buy on this week's shopping list. */
  toBuy: { key: string; name: string }[]
  /** True when the lines were saved. */
  onSave: (rows: ReceiptRow[], shop: string) => boolean
  onBack: () => void
}

const valueOf = (use: ReceiptUse): string => (use.kind === 'have' ? 'have:' + use.key : use.kind)

function choiceOf(value: string, old: ReceiptUse): ReceiptUse {
  if (value.startsWith('have:')) return { kind: 'have', key: value.slice(5) }
  if (value === 'extra') return { kind: 'extra', aisle: old.kind === 'extra' ? old.aisle : 'other' }
  return { kind: 'skip' }
}

/** The check before anything is saved: each line read off a receipt, its name and what to do with it. */
export function ReceiptReview(props: ReceiptReviewProps): JSX.Element {
  const [shop, setShop] = useState(props.shop)
  const [rows, setRows] = useState<ReceiptRow[]>(props.rows)
  const change = (i: number, row: ReceiptRow) => setRows(rows.map((r, j) => (j === i ? row : r)))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    props.onSave(rows, shop)
  }
  return (
    <form className="receipt-review" onSubmit={submit}>
      <h2>Check what was read</h2>
      <p>Choose what to do with each line and fix any names. Nothing is saved until you press "Save these".</p>
      <div className="field">
        <label htmlFor="receipt-shop">Shop</label>
        <input id="receipt-shop" type="text" autoComplete="off" list="receipt-shops" value={shop} onChange={(e) => setShop(e.target.value)} />
        <datalist id="receipt-shops">{props.shops.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <ol className="receipt-rows">
        {rows.map((r, i) => (
          <li key={i}>
            <div className="field grow">
              <label htmlFor={'receipt-name-' + i}>{'Line ' + (i + 1)}</label>
              <input id={'receipt-name-' + i} type="text" autoComplete="off" value={r.name} onChange={(e) => change(i, { ...r, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor={'receipt-use-' + i}>{'What to do with line ' + (i + 1)}</label>
              <select id={'receipt-use-' + i} value={valueOf(r.use)} onChange={(e) => change(i, { ...r, use: choiceOf(e.target.value, r.use) })}>
                {props.toBuy.map((t) => <option key={t.key} value={'have:' + t.key}>{'Tick off: ' + t.name}</option>)}
                <option value="extra">Save as a new extra item</option>
                <option value="skip">Leave it out</option>
              </select>
            </div>
            {r.use.kind === 'extra' && (
              <div className="field">
                <label htmlFor={'receipt-aisle-' + i}>{'Aisle for line ' + (i + 1)}</label>
                <select id={'receipt-aisle-' + i} value={r.use.aisle} onChange={(e) => change(i, { ...r, use: { kind: 'extra', aisle: e.target.value as Aisle } })}>
                  {AISLES.map((a) => <option key={a} value={a}>{AISLE_LABELS[a]}</option>)}
                </select>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="submit">Save these</button>
        <button type="button" className="secondary" onClick={props.onBack}>Start again</button>
      </div>
    </form>
  )
}
```
