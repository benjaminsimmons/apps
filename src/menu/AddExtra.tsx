import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle, type Extra } from './types.ts'
import type { ExtraInput } from './extras.ts'

export interface AddExtraProps {
  /** Saved extra items, for the item box's suggestions. */
  extras: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops: string[]
  /** True when the item was put on the list. */
  onAdd: (input: ExtraInput) => boolean
}

/** One line to add something no meal needs; its shop and aisle are folded under it, and named there once chosen. */
export function AddExtra({ extras, shops, onAdd }: AddExtraProps): JSX.Element {
  const [name, setName] = useState('')
  const [shop, setShop] = useState('')
  const [aisle, setAisle] = useState<Aisle>('other')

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
    if (!onAdd({ name, shop, aisle })) return
    setName('')
    setShop('')
    setAisle('other')
  }

  const chosen = [shop.trim(), aisle === 'other' ? '' : AISLE_LABELS[aisle]].filter((t) => t !== '').join(', ')
  return (
    <form className="add-extra" onSubmit={add}>
      <label htmlFor="extra-name">Add an item</label>
      <div className="add-line">
        <input id="extra-name" type="text" list="extra-names" autoComplete="off" value={name} onChange={(e) => pick(e.target.value)} />
        <button type="submit" aria-label="Add to list">Add</button>
      </div>
      <datalist id="extra-names">{extras.map((x) => <option key={x.id} value={x.name} />)}</datalist>
      <details>
        <summary>{'Shop and aisle' + (chosen === '' ? '' : ': ' + chosen)}</summary>
        <div className="add-where">
          <div className="field">
            <label htmlFor="extra-shop">Shop</label>
            <input id="extra-shop" type="text" list="extra-shops" autoComplete="off" value={shop} onChange={(e) => setShop(e.target.value)} />
            <datalist id="extra-shops">{shops.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="field">
            <label htmlFor="extra-aisle">Aisle</label>
            <select id="extra-aisle" value={aisle} onChange={(e) => setAisle(e.target.value as Aisle)}>
              {AISLES.map((a) => <option key={a} value={a}>{AISLE_LABELS[a]}</option>)}
            </select>
          </div>
        </div>
        <p className="subtitle"><a href="#/menu/extras">Change your saved extra items</a></p>
      </details>
    </form>
  )
}
