# menu ExtrasView.tsx

**File:** `src/menu/ExtrasView.tsx`
**Tests:** `tests/menu-ExtrasView.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/extras.ts`

## Purpose
The "Extra items" page: the saved list of things bought that are not in any meal, such as milk or toilet paper,
to add, rename, move to another shop or aisle, or remove. Part of "Menu planner: edit the shopping list (remove
what we have, add extra items)".

## Interface
```ts
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle, type Extra } from './types.ts'
import type { ExtraInput } from './extras.ts'

export interface ExtrasViewProps {
  /** `liveExtras(data)`. */
  extras: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops: string[]
  /** True when the item was saved. */
  onAdd: (input: ExtraInput) => boolean
  /** True when the item was saved. */
  onUpdate: (id: string, input: ExtraInput) => boolean
  onDelete: (id: string) => void
}

export function ExtrasView(props: ExtrasViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Extra items` and the `<p className="subtitle">` in the Shape, linking to `#/menu/shopping`.
- **empty**: with no extra items, `<p className="empty">` reading `No extra items yet. Add one below, or from the Shopping list.`
- **list**: otherwise `<ul className="extras">` with one `<li>` per item, in the order given: `<span className="name">`, `<span className="facts">` reading the shop (or `Any shop` when `''`), `, ` and the aisle's label, then `Change` and `Delete` buttons with `className="secondary"` and `aria-label` `'Change ' + name` and `'Delete ' + name`. `Delete` calls `onDelete(id)`.
- **change**: `Change` turns that one row into the item form (ids starting `edit-extra`) holding its name, shop and aisle, with `Save item`, and a `Cancel` button. Saving calls `onUpdate(id, input)`; the row goes back to plain text when that returns true. `Cancel` goes back without saving.
- **add**: last, `<h2>Add an extra item</h2>` and the item form (ids starting `new-extra`, aisle starting at `other`) with `Add item`, calling `onAdd(input)` and clearing itself when that returns true.
- **form**: the item form, `ExtraForm`, is not exported. It has `Item` (`<idPrefix>-name`), `Shop` (`<idPrefix>-shop`, suggestions from `shops`) and `Aisle` (`<idPrefix>-aisle`, every aisle with its label).

## Shape
The whole file, exactly:
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle, type Extra } from './types.ts'
import type { ExtraInput } from './extras.ts'

export interface ExtrasViewProps {
  /** `liveExtras(data)`. */
  extras: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops: string[]
  /** True when the item was saved. */
  onAdd: (input: ExtraInput) => boolean
  /** True when the item was saved. */
  onUpdate: (id: string, input: ExtraInput) => boolean
  onDelete: (id: string) => void
}

interface ExtraFormProps {
  idPrefix: string
  start: ExtraInput
  shops: string[]
  submitLabel: string
  resetOnSave: boolean
  onSave: (input: ExtraInput) => boolean
}

function ExtraForm(props: ExtraFormProps): JSX.Element {
  const p = props.idPrefix
  const [name, setName] = useState(props.start.name)
  const [shop, setShop] = useState(props.start.shop)
  const [aisle, setAisle] = useState<Aisle>(props.start.aisle)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave({ name, shop, aisle }) && props.resetOnSave) {
      setName(props.start.name)
      setShop(props.start.shop)
      setAisle(props.start.aisle)
    }
  }
  return (
    <form className="extra-form" onSubmit={submit}>
      <div className="field grow">
        <label htmlFor={p + '-name'}>Item</label>
        <input id={p + '-name'} type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={p + '-shop'}>Shop</label>
        <input id={p + '-shop'} type="text" list={p + '-shops'} autoComplete="off" value={shop} onChange={(e) => setShop(e.target.value)} />
        <datalist id={p + '-shops'}>{props.shops.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <div className="field">
        <label htmlFor={p + '-aisle'}>Aisle</label>
        <select id={p + '-aisle'} value={aisle} onChange={(e) => setAisle(e.target.value as Aisle)}>
          {AISLES.map((a) => <option key={a} value={a}>{AISLE_LABELS[a]}</option>)}
        </select>
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}

export function ExtrasView(props: ExtrasViewProps): JSX.Element {
  const [editing, setEditing] = useState<string | null>(null)
  const row = (x: Extra) => editing === x.id ? (
    <li key={x.id}>
      <ExtraForm idPrefix="edit-extra" start={{ name: x.name, shop: x.shop, aisle: x.aisle }} shops={props.shops} submitLabel="Save item" resetOnSave={false}
        onSave={(input) => { const ok = props.onUpdate(x.id, input); if (ok) setEditing(null); return ok }} />
      <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
    </li>
  ) : (
    <li key={x.id}>
      <span className="name">{x.name}</span>
      <span className="facts">{(x.shop === '' ? 'Any shop' : x.shop) + ', ' + AISLE_LABELS[x.aisle]}</span>
      <button type="button" className="secondary" aria-label={'Change ' + x.name} onClick={() => setEditing(x.id)}>Change</button>
      <button type="button" className="secondary" aria-label={'Delete ' + x.name} onClick={() => props.onDelete(x.id)}>Delete</button>
    </li>
  )
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Extra items</h1>
      <p className="subtitle">Things you buy that are not in any meal, such as milk or toilet paper. Add them to this week's list on the <a href="#/menu/shopping">Shopping list</a>.</p>
      {props.extras.length === 0 ? (
        <p className="empty">No extra items yet. Add one below, or from the Shopping list.</p>
      ) : (
        <ul className="extras">{props.extras.map(row)}</ul>
      )}
      <h2>Add an extra item</h2>
      <ExtraForm idPrefix="new-extra" start={{ name: '', shop: '', aisle: 'other' }} shops={props.shops} submitLabel="Add item" resetOnSave onSave={props.onAdd} />
    </section>
  )
}
```

## Out of scope
Putting an item on this week's list (the Shopping list page does that).
