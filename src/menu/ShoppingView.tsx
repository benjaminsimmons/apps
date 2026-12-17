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
