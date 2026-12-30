import { AISLES, AISLE_LABELS, type Aisle, type MenuData } from './types.ts'
import { addAmounts } from './addAmounts.ts'
import { ingredientKey } from './match.ts'
import { cookingIngredients } from './people.ts'
import { currentWeek, weekMeals } from './week.ts'
import { byName, live } from '../shared/records.ts'

export interface ShoppingItem {
  /** `ingredientKey(name)`. */
  key: string
  name: string
  /** The amounts that are not blank, added up by unit, for example `['1000 g', '1 tin']`. */
  amounts: string[]
  /** The names of the meals and planned freezer batches that need it, each once. */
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
  /** The name of the meal, or of the snack or dessert to freeze; null for an extra item. */
  meal: string | null
  extraId?: string
}

function lines(data: MenuData): Line[] {
  const out: Line[] = []
  for (const meal of weekMeals(data)) {
    for (const ing of cookingIngredients(meal)) out.push({ shop: ing.shop, aisle: ing.aisle, name: ing.name, amount: ing.amount, meal: meal.name })
  }
  for (const item of live(data.freezer ?? []).filter((i) => i.toMake === true)) {
    for (const ing of item.ingredients) out.push({ shop: ing.shop, aisle: ing.aisle, name: ing.name, amount: ing.amount, meal: item.name + ' (to freeze)' })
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
        items: [...(aisles.get(aisle)?.values() ?? [])].map((i) => ({ ...i, amounts: addAmounts(i.amounts) })).sort(byName),
      })),
    }))
}

function haveKeys(data: MenuData): string[] {
  return currentWeek(data)?.have ?? []
}

/** What is left to buy: the week's meals' ingredients, those of the snacks and desserts planned for the freezer, and its extra items, less what is ticked off. */
export function shoppingList(data: MenuData): ShopGroup[] {
  const have = haveKeys(data)
  return group(lines(data).filter((l) => !have.includes(ingredientKey(l.name))))
}

/** The items ticked off, by name. */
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
