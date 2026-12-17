# menu ShoppingView.tsx

**File:** `src/menu/ShoppingView.tsx`
**Tests:** `tests/menu-ShoppingView.test.tsx`
**Depends on:** `src/menu/shopping.ts`, `src/menu/types.ts`, `src/menu/extras.ts`

## Purpose
The week's shopping list on screen: one part per shop, the aisles inside it, and each item with how much and
which meals need it, plus a button to copy the whole list as text.

## Interface
```ts
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle, type Extra } from './types.ts'
import { shoppingText, type ShopGroup, type ShoppingItem } from './shopping.ts'
import type { ExtraInput } from './extras.ts'

export interface ShoppingViewProps {
  /** `shoppingList(data)`. */
  groups: ShopGroup[]
  /** `haveList(data)`: items ticked as already at home. None when not given. */
  have?: ShoppingItem[]
  /** `liveExtras(data)`, for the item box's suggestions. */
  extras?: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops?: string[]
  /** Ticks an item (by key) as at home, or puts it back. The buttons show only when given. */
  onHave?: (key: string) => void
  /** True when the item was put on the list. The form shows only when given. */
  onAddExtra?: (input: ExtraInput) => boolean
  /** Takes an extra item off this week's list. The buttons show only when given. */
  onRemoveExtra?: (extraId: string) => void
}

export const COPIED: string
export const COPY_FAILED: string
export function ShoppingView(props: ShoppingViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Shopping list`.
- **empty**: with no groups and nothing ticked as at home, a `<p className="empty">` holding `Nothing to buy yet. `, then `<a href="#/menu/pick">Pick this week's meals</a>`, then ` first.`, and nothing else.
- **copy**: otherwise first a `type="button"` button reading `Copy list` that calls `navigator.clipboard.writeText(shoppingText(props.groups))`, then shows `COPIED` in a `<p role="status">` straight after the button, or `COPY_FAILED` when that rejects or there is no clipboard.
- **add**: when `onAddExtra` is given, then `<form className="add-extra">` with `Add an item` (id `extra-name`, suggestions from `extras`), `Shop` (id `extra-shop`, suggestions from `shops`) and `Aisle` (id `extra-aisle`, every aisle, starting at `other`), a `Add to list` submit button and a link `Change your saved extra items` to `#/menu/extras`.
  Typing or picking a saved item's name (ignoring case) fills in its shop and aisle. Submitting calls `onAddExtra({ name, shop, aisle })`; when that returns true the form is cleared.
- **shops**: then one `<section className="shop" aria-labelledby={'shop-' + index}>` per group, in order, starting with `<h2 id={'shop-' + index}>` with the shop's name.
- **aisles**: inside, per aisle in order, an `<h3>` with its `label`, then `<ul className="shopping-items">` with one `<li>` per item holding `<span className="name">`, `<span className="amount">` (only when it has amounts, joined with ` + `) and `<span className="for">` with its meals joined with `, `.
- **have-it**: when `onHave` is given, each item also has a `Have it` button (`aria-label` `'Have ' + name`) that calls `onHave(item.key)`. An item from an extra item, when `onRemoveExtra` is given, also has a `Remove` button (`aria-label` `'Remove ' + name`) that calls `onRemoveExtra(item.extraId)`.
- **at-home**: last, when `have` has items, `<section className="have" aria-labelledby="have-title">` with `<h2 id="have-title">Already at home</h2>` and a list of their names, each with a `Put back` button (`aria-label` `'Put back ' + name`) calling `onHave(item.key)`.

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle, type Extra } from './types.ts'
import { shoppingText, type ShopGroup, type ShoppingItem } from './shopping.ts'
import type { ExtraInput } from './extras.ts'

export interface ShoppingViewProps {
  /** `shoppingList(data)`. */
  groups: ShopGroup[]
  /** `haveList(data)`: items ticked as already at home. None when not given. */
  have?: ShoppingItem[]
  /** `liveExtras(data)`, for the item box's suggestions. */
  extras?: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops?: string[]
  /** Ticks an item (by key) as at home, or puts it back. The buttons show only when given. */
  onHave?: (key: string) => void
  /** True when the item was put on the list. The form shows only when given. */
  onAddExtra?: (input: ExtraInput) => boolean
  /** Takes an extra item off this week's list. The buttons show only when given. */
  onRemoveExtra?: (extraId: string) => void
}

export const COPIED = 'List copied. Paste it into a note or a message.'
export const COPY_FAILED = 'Copying did not work. Select the list and copy it instead.'

export function ShoppingView(props: ShoppingViewProps): JSX.Element {
  const [status, setStatus] = useState('')
  const [name, setName] = useState('')
  const [shop, setShop] = useState('')
  const [aisle, setAisle] = useState<Aisle>('other')
  const have = props.have ?? []
  const extras = props.extras ?? []

  if (props.groups.length === 0 && have.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Shopping list</h1>
        <p className="empty">Nothing to buy yet. <a href="#/menu/pick">Pick this week's meals</a> first.</p>
      </section>
    )
  }

  function copy(): void {
    if (!navigator.clipboard) {
      setStatus(COPY_FAILED)
      return
    }
    navigator.clipboard.writeText(shoppingText(props.groups))
      .then(() => setStatus(COPIED), () => setStatus(COPY_FAILED))
  }

  // Picking a saved item's name fills in its shop and aisle.
  function pick(value: string): void {
    setName(value)
    const saved = extras.find((x) => x.name.toLowerCase() === value.trim().toLowerCase())
    if (saved !== undefined) {
      setShop(saved.shop)
      setAisle(saved.aisle)
    }
  }

  function add(event: FormEvent): void {
    event.preventDefault()
    if (props.onAddExtra !== undefined && props.onAddExtra({ name, shop, aisle })) {
      setName('')
      setShop('')
      setAisle('other')
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Shopping list</h1>

      <button type="button" onClick={copy}>Copy list</button>
      {status && <p role="status">{status}</p>}

      {props.onAddExtra !== undefined && (
        <form className="add-extra" onSubmit={add}>
          <div className="field grow">
            <label htmlFor="extra-name">Add an item</label>
            <input id="extra-name" type="text" list="extra-names" autoComplete="off" value={name} onChange={(e) => pick(e.target.value)} />
            <datalist id="extra-names">{extras.map((x) => <option key={x.id} value={x.name} />)}</datalist>
          </div>
          <div className="field">
            <label htmlFor="extra-shop">Shop</label>
            <input id="extra-shop" type="text" list="extra-shops" autoComplete="off" value={shop} onChange={(e) => setShop(e.target.value)} />
            <datalist id="extra-shops">{(props.shops ?? []).map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="field">
            <label htmlFor="extra-aisle">Aisle</label>
            <select id="extra-aisle" value={aisle} onChange={(e) => setAisle(e.target.value as Aisle)}>
              {AISLES.map((a) => <option key={a} value={a}>{AISLE_LABELS[a]}</option>)}
            </select>
          </div>
          <button type="submit">Add to list</button>
          <p className="subtitle"><a href="#/menu/extras">Change your saved extra items</a></p>
        </form>
      )}

      {props.groups.map((group, i) => (
        <section key={group.shop} className="shop" aria-labelledby={'shop-' + i}>
          <h2 id={'shop-' + i}>{group.shop}</h2>
          {group.aisles.map((a) => (
            <div key={a.aisle}>
              <h3>{a.label}</h3>
              <ul className="shopping-items">
                {a.items.map((item) => (
                  <li key={item.key}>
                    <span className="name">{item.name}</span>
                    {item.amounts.length > 0 && <span className="amount">{item.amounts.join(' + ')}</span>}
                    <span className="for">{item.meals.join(', ')}</span>
                    {props.onHave !== undefined && (
                      <button type="button" className="secondary" aria-label={'Have ' + item.name} onClick={() => props.onHave?.(item.key)}>Have it</button>
                    )}
                    {props.onRemoveExtra !== undefined && item.extraId !== undefined && (
                      <button type="button" className="secondary" aria-label={'Remove ' + item.name} onClick={() => { if (item.extraId !== undefined) props.onRemoveExtra?.(item.extraId) }}>Remove</button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}

      {have.length > 0 && (
        <section className="have" aria-labelledby="have-title">
          <h2 id="have-title">Already at home</h2>
          <ul className="shopping-items">
            {have.map((item) => (
              <li key={item.key}>
                <span className="name">{item.name}</span>
                {props.onHave !== undefined && (
                  <button type="button" className="secondary" aria-label={'Put back ' + item.name} onClick={() => props.onHave?.(item.key)}>Put back</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
```

## Out of scope
Making the list (`./shopping.ts`), saving the ticks and extra items (the page's actions), editing saved extra items (`ExtrasView`).
