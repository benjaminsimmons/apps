# menu shopping.ts

**File:** `src/menu/shopping.ts`
**Tests:** `tests/menu-shopping.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/match.ts`, `src/menu/week.ts`, `src/shared/records.ts`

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
/** The items ticked as already at home, by name. */
export function haveList(data: MenuData): ShoppingItem[]
export function shoppingText(groups: ShopGroup[]): string
```

## Rules
- **source**: the list is made from `weekMeals(data)`, each meal's ingredients in their order, then the week's extra items (`currentWeek(data).extras`, live ones only, in that order) with no amount and no meal. No week, or nothing picked or added, gives `[]`.
- **have**: lines whose `ingredientKey(name)` is in the week's `have` leave `shoppingList` and make up `haveList`, which is those items, made the same way, sorted by name.
- **extra-id**: an item made from an extra item carries its `extraId`; other items have no `extraId` key.
- **shops**: one `ShopGroup` per shop. Shop names compare in lower case (`aldi` and `ALDI` are one shop), and the name shown is the first spelling met. An ingredient whose shop is `''` goes under `ANY_SHOP`. Shops are sorted by their lower-case name, with `ANY_SHOP` always last.
- **aisles**: in a shop, one `AisleGroup` per aisle that has something in it, in the order of `AISLES`, with `label` `AISLE_LABELS[aisle]`.
- **merge**: in one shop and aisle, ingredients with the same `ingredientKey(name)` make one item: `name` is the first one met, `amounts` every non-blank amount in order, `meals` the meal names in order, each once. The same ingredient at two shops makes two items.
- **item-order**: the items in an aisle are sorted by their lower-case name.
- **text**: `shoppingText(groups)` gives, for each shop, a line with the shop's name, then one line per aisle: two spaces, the label, `: `, then its items joined with `, `, each item being its name, followed by a space and its amounts joined with ` + ` when there are any. Shops are separated by one empty line, with no line break at the end; `[]` gives `''`. Example: `'ALDI\n  Meat: Beef mince 500 g\n  Pantry: Rice, Spaghetti 1 packet\n\nColes\n  Meat: Chicken thighs 600 g + 400 g'`.

## Shape
The whole file, exactly. It uses the shared `dayOfWeek` (`src/shared/dates.ts`) and `byName` (`src/shared/records.ts`) instead of writing them again:
```ts
import { AISLES, AISLE_LABELS, type Aisle, type MenuData } from './types.ts'
import { ingredientKey } from './match.ts'
import { currentWeek, weekMeals } from './week.ts'
import { byName, live } from '../shared/records.ts'

export interface ShoppingItem {
  /** `ingredientKey(name)`. */
  key: string
  name: string
  /** The amounts that are not blank, in meal order, for example `['600 g', '400 g']`. */
  amounts: string[]
  /** The names of the meals that need it, each once. */
  meals: string[]
  /** The extra item's id when the line came from an extra item on this week's list; left out otherwise. */
  extraId?: string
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

interface Line {
  shop: string
  aisle: Aisle
  name: string
  amount: string
  /** The meal's name; null for an extra item. */
  meal: string | null
  extraId?: string
}

function lines(data: MenuData): Line[] {
  const out: Line[] = []
  for (const meal of weekMeals(data)) {
    for (const ing of meal.ingredients) out.push({ shop: ing.shop, aisle: ing.aisle, name: ing.name, amount: ing.amount, meal: meal.name })
  }
  const extras = live(data.extras ?? [])
  for (const id of currentWeek(data)?.extras ?? []) {
    const extra = extras.find((e) => e.id === id)
    if (extra !== undefined) out.push({ shop: extra.shop, aisle: extra.aisle, name: extra.name, amount: '', meal: null, extraId: extra.id })
  }
  return out
}

function group(all: Line[]): ShopGroup[] {
  // shop (lower case) -> shown name, and per aisle the items by key
  const shops = new Map<string, { shop: string; aisles: Map<Aisle, Map<string, ShoppingItem>> }>()
  for (const line of all) {
    const shown = line.shop.trim() === '' ? ANY_SHOP : line.shop.trim()
    const shopKey = shown === ANY_SHOP ? '\uffff' : shown.toLowerCase()
    let shop = shops.get(shopKey)
    if (!shop) { shop = { shop: shown, aisles: new Map() }; shops.set(shopKey, shop) }
    let items = shop.aisles.get(line.aisle)
    if (!items) { items = new Map(); shop.aisles.set(line.aisle, items) }
    const key = ingredientKey(line.name)
    let item = items.get(key)
    if (!item) { item = { key, name: line.name.trim(), amounts: [], meals: [] }; items.set(key, item) }
    if (line.amount.trim() !== '') item.amounts.push(line.amount.trim())
    if (line.meal !== null && !item.meals.includes(line.meal)) item.meals.push(line.meal)
    if (line.extraId !== undefined) item.extraId = line.extraId
  }
  return [...shops.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, { shop, aisles }]) => ({
      shop,
      aisles: AISLES.filter((a) => aisles.has(a)).map((aisle) => ({
        aisle,
        label: AISLE_LABELS[aisle],
        items: [...aisles.get(aisle)!.values()].sort(byName),
      })),
    }))
}

function haveKeys(data: MenuData): string[] {
  return currentWeek(data)?.have ?? []
}

/** What is left to buy: the week's meals' ingredients and its extra items, less what is already at home. */
export function shoppingList(data: MenuData): ShopGroup[] {
  const have = haveKeys(data)
  return group(lines(data).filter((l) => !have.includes(ingredientKey(l.name))))
}

/** The items ticked as already at home, by name. */
export function haveList(data: MenuData): ShoppingItem[] {
  const have = haveKeys(data)
  return group(lines(data).filter((l) => have.includes(ingredientKey(l.name)))).flatMap((s) => s.aisles.flatMap((a) => a.items)).sort(byName)
}

export function shoppingText(groups: ShopGroup[]): string {
  if (groups.length === 0) return ''
  
  const lines: string[] = []
  for (const group of groups) {
    lines.push(group.shop)
    for (const aisle of group.aisles) {
      if (aisle.items.length > 0) {
        lines.push(`  ${aisle.label}: ${aisle.items.map(item => 
          `${item.name} ${item.amounts.length > 0 ? item.amounts.join(' + ') : ''}`.trim()
        ).join(', ')}`)
      }
    }
    lines.push('')
  }
  
  // Remove the trailing empty line
  lines.pop()
  
  return lines.join('\n')
}
```

## Out of scope
Ticking items off while shopping, prices, adding up amounts (`500 g + 500 g` stays as it is).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
        items: [...aisles.get(aisle)!.values()].sort(byName),
=======
        items: [...(aisles.get(aisle)?.values() ?? [])].sort(byName),
>>>>>>> REPLACE
```
