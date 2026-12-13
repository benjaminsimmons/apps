# menu ShoppingView.tsx

**File:** `src/menu/ShoppingView.tsx`
**Tests:** `tests/menu-ShoppingView.test.tsx`
**Depends on:** `src/menu/shopping.ts`

## Purpose
The week's shopping list on screen: one part per shop, the aisles inside it, and each item with how much and
which meals need it, plus a button to copy the whole list as text.

## Interface
```ts
import type { JSX } from 'react'
import type { ShopGroup } from './shopping.ts'

export interface ShoppingViewProps {
  /** `shoppingList(data)`. */
  groups: ShopGroup[]
}

export const COPIED = 'List copied. Paste it into a note or a message.'
export const COPY_FAILED = 'Copying did not work. Select the list and copy it instead.'

export function ShoppingView(props: ShoppingViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Shopping list`.
- **empty**: with no groups, a `<p className="empty">` holding `Nothing to buy yet. `, then `<a href="#/menu/pick">Pick this week's meals</a>`, then ` first.`, and nothing else.
- **copy**: otherwise first a `type="button"` button reading `Copy list` that calls `navigator.clipboard.writeText(shoppingText(props.groups))`, then shows `COPIED` in a `<p role="status">` straight after the button, or `COPY_FAILED` when that rejects or `navigator.clipboard` is missing.
- **shops**: then one `<section className="shop" aria-labelledby={'shop-' + index}>` per group, in order, starting with `<h2 id={'shop-' + index}>` with the shop's name.
- **aisles**: inside, per aisle in order, an `<h3>` with its `label`, then `<ul className="shopping-items">` with one `<li>` per item holding `<span className="name">` with its name, `<span className="amount">` with its amounts joined with ` + ` (only when there are any), and `<span className="for">` with its meals joined with `, `.

## Shape
```tsx
import { useState, type JSX } from 'react'
import { shoppingText, type ShopGroup } from './shopping.ts'

const [status, setStatus] = useState('')
function copy(): void {
  if (!navigator.clipboard) { setStatus(COPY_FAILED); return }
  navigator.clipboard.writeText(shoppingText(props.groups)).then(() => setStatus(COPIED), () => setStatus(COPY_FAILED))
}
// one shop:
<section key={g.shop} className="shop" aria-labelledby={'shop-' + i}>
  <h2 id={'shop-' + i}>{g.shop}</h2>
  {g.aisles.map((a) => (
    <div key={a.aisle}>
      <h3>{a.label}</h3>
      <ul className="shopping-items">
        {a.items.map((item) => (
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
```

## Out of scope
Ticking items off, sharing to another app.
