import { AISLES, AISLE_LABELS, type Aisle, type DateString, type MenuData } from './types.ts'
import { addAmounts, canScale } from './addAmounts.ts'
import { ingredientKey } from './match.ts'
import { cookingIngredients } from './people.ts'
import { eatenIn, isBought, usualRange, type ShopRange } from './shopDays.ts'
import { currentWeek } from './currentWeek.ts'
import { byName, live } from '../shared/records.ts'

export interface ShoppingItem {
  /** `ingredientKey(name)`. */
  key: string
  name: string
  /** The amounts that are not blank, added up by unit, for example `['1000 g', '1 tin']`. */
  amounts: string[]
  /** The names of the meals and planned freezer batches that need it, each once, with how often when more than once: `Tuna wraps (2 days)`. */
  meals: string[]
  /** The extra item's id when the line came from an extra item on this week's list; left out otherwise. */
  extraId?: string
  /** The days a meal needs it, in order. */
  days: DateString[]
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
  /** The days it is needed, for a meal. */
  days?: DateString[]
}

/** What the meals in the days shopped for need, either still to buy or already ticked off. */
function mealLines(data: MenuData, range: ShopRange | null, bought: boolean): Line[] {
  const eaten = range === null ? [] : eatenIn(data, range)
  return [...new Set(eaten.map((e) => e.meal))].flatMap((meal) => {
    const all = eaten.filter((e) => e.meal === meal)
    return meal.ingredients.flatMap((ing, i): Line[] => {
      const on = all.filter((e) => isBought(e.week, ingredientKey(ing.name), e.date) === bought)
      const times = on.length
      if (times === 0) return []
      // Days, unless it is picked for two meals of the day.
      const often = times + (new Set(on.map((e) => e.slot)).size === 1 ? ' days' : ' times')
      const scaled = cookingIngredients(meal, times)[i]
      // One with no number to multiply says how many times it is needed instead.
      const amount = times === 1 || canScale(ing.amount) ? scaled.amount : (scaled.amount.trim() + ' ' + times + ' times').trim()
      return [{ shop: ing.shop, aisle: ing.aisle, name: ing.name, amount, meal: times === 1 ? meal.name : meal.name + ' (' + often + ')', days: on.map((e) => e.date) }]
    })
  })
}

function lines(data: MenuData, range: ShopRange | null, bought: boolean): Line[] {
  const have = currentWeek(data)?.have ?? []
  const out: Line[] = []
  for (const item of live(data.freezer ?? []).filter((i) => i.toMake === true)) {
    for (const ing of item.ingredients) out.push({ shop: ing.shop, aisle: ing.aisle, name: ing.name, amount: ing.amount, meal: item.name + ' (to freeze)' })
  }
  const extras = live(data.extras ?? [])
  for (const id of currentWeek(data)?.extras ?? []) {
    const extra = extras.find((e) => e.id === id)
    if (extra !== undefined) out.push({ shop: extra.shop, aisle: extra.aisle, name: extra.name, amount: '', meal: null, extraId: extra.id })
  }
  return [...mealLines(data, range, bought), ...out.filter((l) => have.includes(ingredientKey(l.name)) === bought)]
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
    if (!item) { item = { key, name: line.name.trim(), amounts: [], meals: [], days: [] }; items.set(key, item) }
    if (line.amount.trim() !== '') item.amounts.push(line.amount.trim())
    if (line.meal !== null && !item.meals.includes(line.meal)) item.meals.push(line.meal)
    if (line.extraId !== undefined) item.extraId = line.extraId
    item.days = [...new Set([...item.days, ...(line.days ?? [])])].sort()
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

/** What is left to buy for the days shopped for: the meals' ingredients, those of the snacks and desserts planned for the freezer, and the extra items, less what is ticked off. */
export function shoppingList(data: MenuData, range = usualRange(data)): ShopGroup[] {
  return group(lines(data, range, false))
}

/** The items ticked off, by name. */
export function haveList(data: MenuData, range = usualRange(data)): ShoppingItem[] {
  return group(lines(data, range, true)).flatMap((s) => s.aisles.flatMap((a) => a.items)).sort(byName)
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
