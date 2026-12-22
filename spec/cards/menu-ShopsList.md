# menu ShopsList.tsx

**File:** `src/menu/ShopsList.tsx`
**Tests:** `tests/menu-ShopsList.test.tsx`
**Depends on:** none

## Purpose
The "Shops" section of the Menu planner's Settings, where the list of shops is added to, put in order, renamed and
trimmed ("Menu planner: shop drop-down that suggests as you type, with an editable shop list"). Buttons only, no
dragging, each labelled with its shop's name.

## Interface
```ts
export interface ShopsListProps {
  shops: string[]
  onAdd: (name: string) => boolean
  onRename: (from: string, to: string) => boolean
  onMove: (name: string, step: -1 | 1) => void
  onDelete: (name: string) => void
}
export function ShopsList(props: ShopsListProps): JSX.Element
```

## Rules
- **heading**: `<section className="shops" aria-labelledby="shops-title">` with `<h2 id="shops-title">Shops</h2>`, then a `<p>` reading: `Your shops, in the order you want them. They are offered in the Shop box of every ingredient and extra item, narrowing as you type. A shop you type there that is not on the list is added to it. Renaming a shop renames it on every ingredient and extra item that uses it; removing one leaves those as they are.`
- **empty**: with no shops, `<p className="empty">` reading `No shops yet. Add one below, or type one in an ingredient's Shop box.` and no list.
- **list**: else `<ol className="shop-list">`, one `<li>` per shop in order, holding `<span className="name">`, then `secondary` buttons `Up`, `Down`, `Rename` and `Remove`, labelled `Move <shop> up`, `Move <shop> down`, `Rename <shop>`, `Remove <shop>`. `Up` is disabled on the first shop and `Down` on the last. Up and Down call `onMove(shop, -1)` and `onMove(shop, 1)`; Remove calls `onDelete(shop)`.
- **rename**: Rename swaps that row for `<form className="shop-rename">` with `<label htmlFor="shop-rename">` reading `New name for <shop>`, `<input id="shop-rename">` starting at the shop's name and focused, `<button type="submit">Save name</button>` and a `secondary` `Cancel`. Submitting calls `onRename(shop, text)`; when true the row goes back to normal; Cancel goes back without a call.
- **add**: last, `<form className="shop-add">` with a `<div className="field grow">` holding `<label htmlFor="new-shop">New shop</label>` and `<input id="new-shop">`, then `<button type="submit">Add shop</button>`. Submitting calls `onAdd(text)`, and empties the box when it returns true.

## Out of scope
The rules for names, order and renaming (`shops.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type FormEvent, type JSX } from 'react'

export interface ShopsListProps {
  /** The shop list's names in order (`shopNames`). */
  shops: string[]
  /** True when the shop was added. */
  onAdd: (name: string) => boolean
  /** True when the shop was renamed. */
  onRename: (from: string, to: string) => boolean
  onMove: (name: string, step: -1 | 1) => void
  onDelete: (name: string) => void
}

/** The Settings section where the household's shops are added, renamed, put in order and removed. */
export function ShopsList(props: ShopsListProps): JSX.Element {
  const [editing, setEditing] = useState<string | null>(null)
  const [rename, setRename] = useState('')
  const [name, setName] = useState('')
  const startRename = (shop: string) => { setEditing(shop); setRename(shop) }
  const saveRename = (event: FormEvent) => {
    event.preventDefault()
    if (editing !== null && props.onRename(editing, rename)) setEditing(null)
  }
  const add = (event: FormEvent) => {
    event.preventDefault()
    if (props.onAdd(name)) setName('')
  }
  const last = props.shops.length - 1
  const row = (shop: string, i: number) => editing === shop ? (
    <li key={shop}>
      <form className="shop-rename" onSubmit={saveRename}>
        <label htmlFor="shop-rename">{'New name for ' + shop}</label>
        <input id="shop-rename" type="text" autoComplete="off" autoFocus value={rename} onChange={(e) => setRename(e.target.value)} />
        <button type="submit">Save name</button>
        <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
      </form>
    </li>
  ) : (
    <li key={shop}>
      <span className="name">{shop}</span>
      <button type="button" className="secondary" aria-label={'Move ' + shop + ' up'} disabled={i === 0} onClick={() => props.onMove(shop, -1)}>Up</button>
      <button type="button" className="secondary" aria-label={'Move ' + shop + ' down'} disabled={i === last} onClick={() => props.onMove(shop, 1)}>Down</button>
      <button type="button" className="secondary" aria-label={'Rename ' + shop} onClick={() => startRename(shop)}>Rename</button>
      <button type="button" className="secondary" aria-label={'Remove ' + shop} onClick={() => props.onDelete(shop)}>Remove</button>
    </li>
  )
  return (
    <section className="shops" aria-labelledby="shops-title">
      <h2 id="shops-title">Shops</h2>
      <p>Your shops, in the order you want them. They are offered in the Shop box of every ingredient and extra item, narrowing as you type. A shop you type there that is not on the list is added to it. Renaming a shop renames it on every ingredient and extra item that uses it; removing one leaves those as they are.</p>
      {props.shops.length === 0
        ? <p className="empty">No shops yet. Add one below, or type one in an ingredient's Shop box.</p>
        : <ol className="shop-list">{props.shops.map(row)}</ol>}
      <form className="shop-add" onSubmit={add}>
        <div className="field grow">
          <label htmlFor="new-shop">New shop</label>
          <input id="new-shop" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit">Add shop</button>
      </form>
    </section>
  )
}
```
