import { live, touch } from '../shared/records.ts'
import { MenuError } from './types.ts'
import type { Extra, FreezerItem, Meal, MenuData, Shop } from './types.ts'

export const SHOP_NAME = "Enter the shop's name."
export const SHOP_TAKEN = 'That shop is on the list already.'
export const NO_SHOP = 'That shop is no longer on the list.'
export const SHOP_NAME_MAX = 40

const key = (name: string): string => name.trim().toLowerCase()

/** The shops the live meals' and frozen snacks' ingredients and the live extra items use, each once in its first spelling, in the order met. */
export function usedShops(data: MenuData): string[] {
  const seen = new Map<string, string>()
  const note = (shop: string) => { if (shop.trim() !== '' && !seen.has(key(shop))) seen.set(key(shop), shop.trim()) }
  for (const made of [...live(data.meals), ...live(data.freezer ?? [])]) for (const i of made.ingredients) note(i.shop)
  for (const extra of live(data.extras ?? [])) note(extra.shop)
  return [...seen.values()]
}

/** The live saved shops, lowest `order` first. */
function liveShops(data: MenuData): Shop[] {
  return [...live(data.shops ?? [])].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}

/** Shops in use that are not on the saved list and were not taken off it, in the order met. */
function unlisted(data: MenuData): string[] {
  const known = new Set((data.shops ?? []).map((s) => key(s.name)))
  return usedShops(data).filter((name) => !known.has(key(name)))
}

/** The shop list's names: the saved shops in order, then any shop in use that is not on it and was never taken off it. */
export function shopNames(data: MenuData): string[] {
  return [...liveShops(data).map((s) => s.name), ...unlisted(data)]
}

/** The data with every name `shopNames` gives saved as a shop; unchanged when they all are. */
function withList(data: MenuData, now: Date, makeId: () => string): MenuData {
  const missing = unlisted(data)
  if (data.shops !== undefined && missing.length === 0) return data
  const shops = data.shops ?? []
  const first = shops.reduce((most, s) => Math.max(most, s.order + 1), 0)
  return { ...data, shops: [...shops, ...missing.map((name, i) => ({ id: makeId(), name, order: first + i, updatedAt: now.toISOString() }))] }
}

function clean(name: string): string {
  const tidy = name.trim().slice(0, SHOP_NAME_MAX)
  if (tidy === '') throw new MenuError(SHOP_NAME)
  return tidy
}

function find(data: MenuData, name: string): Shop {
  const shop = liveShops(data).find((s) => key(s.name) === key(name))
  if (shop === undefined) throw new MenuError(NO_SHOP)
  return shop
}

/** Puts the shop last on a list that does not hold it, bringing back a removed shop of the same name. */
function insert(data: MenuData, name: string, now: Date, makeId: () => string): MenuData {
  const shops = data.shops ?? []
  const order = shops.reduce((most, s) => Math.max(most, s.order + 1), 0)
  const gone = shops.find((s) => s.deleted === true && key(s.name) === key(name))
  if (gone !== undefined) return { ...data, shops: shops.map((s) => (s === gone ? touch({ ...s, name, order, deleted: false }, now) : s)) }
  return { ...data, shops: [...shops, { id: makeId(), name, order, updatedAt: now.toISOString() }] }
}

export function addShop(data: MenuData, name: string, now: Date, makeId: () => string): MenuData {
  const tidy = clean(name)
  const listed = withList(data, now, makeId)
  if (shopNames(listed).some((n) => key(n) === key(tidy))) throw new MenuError(SHOP_TAKEN)
  return insert(listed, tidy, now, makeId)
}

/** Adds a shop just typed on an ingredient or extra item when it is not on the list; gives `data` itself when blank or listed. */
export function noteShop(data: MenuData, name: string, now: Date, makeId: () => string): MenuData {
  if (name.trim() === '' || shopNames(data).some((n) => key(n) === key(name))) return data
  return insert(withList(data, now, makeId), name.trim().slice(0, SHOP_NAME_MAX), now, makeId)
}

/** Renames a shop on the list, and in every live meal's and frozen snack's ingredients and live extra item that use it. */
export function renameShop(data: MenuData, from: string, to: string, now: Date, makeId: () => string): MenuData {
  const listed = withList(data, now, makeId)
  const shop = find(listed, from)
  const name = clean(to)
  if (liveShops(listed).some((s) => s.id !== shop.id && key(s.name) === key(name))) throw new MenuError(SHOP_TAKEN)
  const old = key(shop.name)
  const inIngredients = <T extends Meal | FreezerItem>(m: T): T => m.deleted === true || !m.ingredients.some((i) => key(i.shop) === old) ? m
    : touch({ ...m, ingredients: m.ingredients.map((i) => (key(i.shop) === old ? { ...i, shop: name } : i)) }, now)
  const extra = (x: Extra): Extra => (x.deleted !== true && key(x.shop) === old ? touch({ ...x, shop: name }, now) : x)
  return {
    ...listed,
    shops: (listed.shops ?? []).map((s) => (s.id === shop.id ? touch({ ...s, name }, now) : s)),
    meals: listed.meals.map(inIngredients),
    ...(listed.freezer !== undefined ? { freezer: listed.freezer.map(inIngredients) } : {}),
    ...(listed.extras !== undefined ? { extras: listed.extras.map(extra) } : {}),
  }
}

/** Moves a shop one place up (-1) or down (1); gives `data` itself at either end. */
export function moveShop(data: MenuData, name: string, step: -1 | 1, now: Date, makeId: () => string): MenuData {
  const listed = withList(data, now, makeId)
  const order = liveShops(listed)
  const from = order.indexOf(find(listed, name))
  const to = from + step
  if (to < 0 || to >= order.length) return data
  ;[order[from], order[to]] = [order[to], order[from]]
  const place = new Map(order.map((s, i) => [s.id, i]))
  const shops = (listed.shops ?? []).map((s) => {
    const i = place.get(s.id)
    return i === undefined || i === s.order ? s : touch({ ...s, order: i }, now)
  })
  return { ...listed, shops }
}

/** Takes a shop off the list. Ingredients and extra items keep the shop's name. */
export function deleteShop(data: MenuData, name: string, now: Date, makeId: () => string): MenuData {
  const listed = withList(data, now, makeId)
  const shop = find(listed, name)
  return { ...listed, shops: (listed.shops ?? []).map((s) => (s.id === shop.id ? touch({ ...s, deleted: true }, now) : s)) }
}
