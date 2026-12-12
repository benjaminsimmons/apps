import { AISLES, AISLE_LABELS, type Aisle, type MenuData } from './types.ts'
import { ingredientKey } from './match.ts'
import { weekMeals } from './week.ts'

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
