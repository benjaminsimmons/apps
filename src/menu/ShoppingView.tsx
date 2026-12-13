import { useState, type JSX } from 'react'
import { shoppingText, type ShopGroup } from './shopping.ts'

export interface ShoppingViewProps {
  /** `shoppingList(data)`. */
  groups: ShopGroup[]
}

export const COPIED = 'List copied. Paste it into a note or a message.'
export const COPY_FAILED = 'Copying did not work. Select the list and copy it instead.'

export function ShoppingView(props: ShoppingViewProps): JSX.Element {
  const [status, setStatus] = useState('')
  
  if (props.groups.length === 0) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Shopping list</h1>
        <p className="empty">Nothing to buy yet. <a href="#/menu/pick">Pick this week's meals</a> first.</p>
      </section>
    )
  }
  
  function copy(): void {
    if (!navigator.clipboard) { 
      setStatus(COPY_FAILED); 
      return 
    }
    navigator.clipboard.writeText(shoppingText(props.groups))
      .then(() => setStatus(COPIED), () => setStatus(COPY_FAILED))
  }
  
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Shopping list</h1>
      
      <button type="button" onClick={copy}>Copy list</button>
      {status && <p role="status">{status}</p>}
      
      {props.groups.map((group, i) => (
        <section key={group.shop} className="shop" aria-labelledby={'shop-' + i}>
          <h2 id={'shop-' + i}>{group.shop}</h2>
          {group.aisles.map((aisle) => (
            <div key={aisle.aisle}>
              <h3>{aisle.label}</h3>
              <ul className="shopping-items">
                {aisle.items.map((item) => (
                  <li key={item.key}>
                    <span className="name">{item.name}</span>
                    {item.amounts.length > 0 && <span className="amount">{item.amounts.join(' + ')}</span>}
                    <span className="for">{item.meals.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </section>
  )
}
