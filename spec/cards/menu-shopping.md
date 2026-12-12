# menu shopping.ts

**File:** `src/menu/shopping.ts`
**Tests:** `tests/menu-shopping.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/match.ts`, `src/menu/week.ts`

## Purpose
The week's shopping list: every ingredient of the picked meals, sorted by shop, then grouped by aisle within each
shop, with the same ingredient from two meals on one line. Also the list as plain text, to copy into a message or a note.

## Interface
```ts
import type { Aisle, MenuData } from './types.ts'

export interface ShoppingItem {
  /** `ingredientKey(name)`. */
  key: string
  name: string
  /** The amounts that are not blank, in meal order, for example `['600 g', '400 g']`. */
  amounts: string[]
  /** The names of the meals that need it, each once. */
  meals: string[]
}
export interface AisleGroup {
  aisle: Aisle
  label: string
  items: ShoppingItem[]
}
export interface ShopGroup {
  shop: string
  aisles: AisleGroup[]
}

export const ANY_SHOP = 'Any shop'

export function shoppingList(data: MenuData): ShopGroup[]
export function shoppingText(groups: ShopGroup[]): string
```

## Rules
- **source**: the list is made from `weekMeals(data)`, each meal's ingredients in their order. No week, or no picked meals, gives `[]`.
- **shops**: one `ShopGroup` per shop. Shop names compare in lower case (`aldi` and `ALDI` are one shop), and the name shown is the first spelling met. An ingredient whose shop is `''` goes under `ANY_SHOP`. Shops are sorted by their lower-case name, with `ANY_SHOP` always last.
- **aisles**: in a shop, one `AisleGroup` per aisle that has something in it, in the order of `AISLES`, with `label` `AISLE_LABELS[aisle]`.
- **merge**: in one shop and aisle, ingredients with the same `ingredientKey(name)` make one item: `name` is the first one met, `amounts` every non-blank amount in order, `meals` the meal names in order, each once. The same ingredient at two shops makes two items.
- **item-order**: the items in an aisle are sorted by their lower-case name.
- **text**: `shoppingText(groups)` gives, for each shop, a line with the shop's name, then one line per aisle: two spaces, the label, `: `, then its items joined with `, `, each item being its name, followed by a space and its amounts joined with ` + ` when there are any. Shops are separated by one empty line, with no line break at the end; `[]` gives `''`. Example: `'ALDI\n  Meat: Beef mince 500 g\n  Pantry: Rice, Spaghetti 1 packet\n\nColes\n  Meat: Chicken thighs 600 g + 400 g'`.

## Shape
The imports are exactly these three lines; nothing else is imported:
```ts
import { AISLES, AISLE_LABELS, type Aisle, type MenuData } from './types.ts'
import { ingredientKey } from './match.ts'
import { weekMeals } from './week.ts'

export function shoppingList(data: MenuData): ShopGroup[] {
  // shop (lower case) -> shown name, and per aisle the items by key
  const shops = new Map<string, { shop: string; aisles: Map<Aisle, Map<string, ShoppingItem>> }>()
  for (const meal of weekMeals(data)) {
    for (const ing of meal.ingredients) {
      const shown = ing.shop.trim() === '' ? ANY_SHOP : ing.shop.trim()
      const shopKey = shown === ANY_SHOP ? '\uffff' : shown.toLowerCase()
      let shop = shops.get(shopKey)
      if (!shop) { shop = { shop: shown, aisles: new Map() }; shops.set(shopKey, shop) }
      let items = shop.aisles.get(ing.aisle)
      if (!items) { items = new Map(); shop.aisles.set(ing.aisle, items) }
      const key = ingredientKey(ing.name)
      let item = items.get(key)
      if (!item) { item = { key, name: ing.name.trim(), amounts: [], meals: [] }; items.set(key, item) }
      if (ing.amount.trim() !== '') item.amounts.push(ing.amount.trim())
      if (!item.meals.includes(meal.name)) item.meals.push(meal.name)
    }
  }
  return [...shops.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, { shop, aisles }]) => ({
      shop,
      aisles: AISLES.filter((a) => aisles.has(a)).map((aisle) => ({
        aisle,
        label: AISLE_LABELS[aisle],
        items: [...aisles.get(aisle)!.values()].sort((x, y) => x.name.toLowerCase().localeCompare(y.name.toLowerCase())),
      })),
    }))
}
```

## Out of scope
Ticking items off while shopping, prices, adding up amounts (`500 g + 500 g` stays as it is).
