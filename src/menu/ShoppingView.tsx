import { useState, type JSX, type ReactNode } from 'react'
import { forDays } from './shopDays.ts'
import type { DateString, Extra } from './types.ts'
import { AddExtra } from './AddExtra.tsx'
import { shoppingText, type ShopGroup, type ShoppingItem } from './shopping.ts'
import type { ExtraInput } from './extras.ts'

export interface ShoppingViewProps {
  /** `shoppingList(data)`. */
  groups: ShopGroup[]
  /** `haveList(data)`: items ticked off, bought or already at home. None when not given. */
  have?: ShoppingItem[]
  /** `liveExtras(data)`, for the item box's suggestions. */
  extras?: Extra[]
  /** Shop names already used, for the shop box's suggestions. */
  shops?: string[]
  /** The freezer snacks to make more of, by name. */
  lowInFreezer?: string[]
  /** The first day shopped for, to say which days an item is for; left out to not say. */
  from?: DateString
  /** The days to shop for, above the list. */
  children?: ReactNode
  /** Ticks an item off (by key, true), or puts it back (false). The tick boxes show only when given. */
  onHave?: (key: string, bought: boolean) => void
  /** True when the item was put on the list. The form shows only when given. */
  onAddExtra?: (input: ExtraInput) => boolean
  /** Takes an extra item off this week's list. The buttons show only when given. */
  onRemoveExtra?: (extraId: string) => void
}

export const COPIED = 'List copied. Paste it into a note or a message.'
export const COPY_FAILED = 'Copying did not work. Select the list and copy it instead.'

export function ShoppingView(props: ShoppingViewProps): JSX.Element {
  const [status, setStatus] = useState('')
  const have = props.have ?? []
  const low = props.lowInFreezer ?? []
  const freezer = low.length > 0 && <p>{'Running low in the freezer: ' + low.join(', ') + '. '}<a href="#/menu/freezer">Plan a batch</a></p>

  if (props.groups.length === 0 && have.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Shopping list</h1>
        {props.children}
        <p className="empty">Nothing to buy yet. <a href="#/menu/pick">Pick this week's meals</a> first.</p>
        {freezer}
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

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Shopping list</h1>
      <div className="shopping-top">
        {props.children}
        <button type="button" onClick={copy}>Copy list</button>
      </div>
      {status && <p role="status">{status}</p>}

      {freezer}

      {props.onAddExtra !== undefined && <AddExtra extras={props.extras ?? []} shops={props.shops ?? []} onAdd={props.onAddExtra} />}

      {props.groups.map((group, i) => (
        <section key={group.shop} className="shop" aria-labelledby={'shop-' + i}>
          <h2 id={'shop-' + i}>{group.shop}</h2>
          {group.aisles.map((a) => (
            <div key={a.aisle}>
              <h3>{a.label}</h3>
              <ul className="shopping-items">
                {a.items.map((item) => (
                  <li key={item.key}>
                    <label>
                      {props.onHave !== undefined && <input type="checkbox" checked={false} aria-label={'Have ' + item.name} onChange={() => props.onHave?.(item.key, true)} />}
                      <span className="name">{item.name}</span>
                      {item.amounts.length > 0 && <span className="amount">{item.amounts.join(' + ')}</span>}
                      {item.meals.length > 0 && <span className="for">{item.meals.join(', ')}{props.from !== undefined && item.days.length > 0 && ' · ' + forDays(item.days)}</span>}
                    </label>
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
          <h2 id="have-title">Ticked off</h2>
          <ul className="shopping-items">
            {have.map((item) => (
              <li key={item.key}>
                <label>
                  {props.onHave !== undefined && <input type="checkbox" checked={true} aria-label={'Put back ' + item.name} onChange={() => props.onHave?.(item.key, false)} />}
                  <span className="name">{item.name}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
