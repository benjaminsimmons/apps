import { live, touch } from '../shared/records.ts'
import { MenuError, WEEK_ID } from './types.ts'
import { matchItem } from './match.ts'
import { shoppingList } from './shopping.ts'
import { currentWeek } from './week.ts'
import { addExtra } from './extras.ts'
import { noteShop } from './shops.ts'
import type { Aisle, MenuData } from './types.ts'

export const RECEIPT_EMPTY = "Paste the receipt's text first."
export const RECEIPT_NOTHING = 'No items were found in that. Paste the lines with the things you bought.'
export const SAVE_NOTHING = 'Choose at least one line to save.'

/** What was read off a receipt: its shop (`''` when not known) and the things bought, each once. */
export interface ReadReceipt {
  shop: string
  items: string[]
}

/** What to do with one line: tick a shopping list item off, save it as a new extra item, or leave it out. */
export type ReceiptUse = { kind: 'have'; key: string } | { kind: 'extra'; aisle: Aisle } | { kind: 'skip' }

export interface ReceiptRow {
  name: string
  use: ReceiptUse
}

/** Lines about the payment, the shop or the totals, never a thing bought. */
const NOT_ITEMS = /\b(sub-?total|total|gst|tax|eftpos|visa|mastercard|amex|debit|credit|card|cash|change|balance|savings?|saved|discount|rounding|receipt|invoice|abn|tel|phone|thank|www|http|member|points)\b/i

const hasWord = (text: string, word: string): boolean =>
  new RegExp('(^|[^a-z0-9])' + word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(text.toLowerCase())

/** One receipt line as a thing bought, without its barcode, quantity, unit price and price; `''` when it is not one. */
function itemOf(line: string, shop: string): string {
  let text = line.replace(/\s+/g, ' ').trim()
  if (NOT_ITEMS.test(text) || (shop !== '' && hasWord(text, shop))) return ''
  text = text.replace(/^\d{5,}\s+/, '')
  text = text.replace(/^\d+\s*(x|@)\s*(\$?\d+([.,]\d{2})?\s+)?/i, '')
  while (/\s-?\$?\d+[.,]\d{2}\s*[A-Z*]?$/.test(' ' + text)) text = (' ' + text).replace(/\s-?\$?\d+[.,]\d{2}\s*[A-Z*]?$/, '').trim()
  text = text.replace(/\s+@.*$/, '').trim()
  if ((text.match(/[a-z]/gi) ?? []).length < 2) return ''
  return text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text
}

/** Reads a receipt's text with code alone: the first of `shops` named in it, and the things bought, each once. */
export function readReceipt(text: string, shops: string[]): ReadReceipt {
  if (text.trim() === '') throw new MenuError(RECEIPT_EMPTY)
  const shop = shops.find((s) => s.trim() !== '' && hasWord(text, s.trim())) ?? ''
  const seen = new Set<string>()
  const items: string[] = []
  for (const line of text.split('\n')) {
    const item = itemOf(line, shop)
    if (item !== '' && !seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase())
      items.push(item)
    }
  }
  if (items.length === 0) throw new MenuError(RECEIPT_NOTHING)
  return { shop, items }
}

/** The things still to buy on this week's shopping list, in list order. */
export function toBuy(data: MenuData): { key: string; name: string }[] {
  return shoppingList(data).flatMap((g) => g.aisles.flatMap((a) => a.items)).map((i) => ({ key: i.key, name: i.name }))
}

/** A first guess for each line: tick off the shopping list item it matches, else save it as a new extra item. */
export function receiptRows(items: string[], data: MenuData): ReceiptRow[] {
  const keys = toBuy(data).map((t) => t.key)
  return items.map((name) => {
    const key = matchItem(name, keys)
    return { name, use: key === null ? { kind: 'extra', aisle: 'other' } : { kind: 'have', key } }
  })
}

/**
 * Saves the checked lines as one change: each `have` line ticks its item off this week's list, each `extra` line
 * becomes a new extra item at `shop` (one already saved with that name is left as it is), and `shop` joins the shop list.
 */
export function saveReceipt(data: MenuData, rows: ReceiptRow[], shop: string, now: Date, makeId: () => string): { data: MenuData; ticked: number; added: number } {
  const chosen = rows.filter((r) => r.use.kind !== 'skip' && r.name.trim() !== '')
  if (chosen.length === 0) throw new MenuError(SAVE_NOTHING)
  let next = data
  let ticked = 0
  let added = 0
  const week = currentWeek(next)
  if (week !== null) {
    const have = [...(week.have ?? [])]
    for (const r of chosen) if (r.use.kind === 'have' && !have.includes(r.use.key)) have.push(r.use.key)
    ticked = have.length - (week.have ?? []).length
    if (ticked > 0) next = { ...next, weeks: next.weeks.map((w) => (w.id === WEEK_ID && w.deleted !== true ? touch({ ...w, have }, now) : w)) }
  }
  for (const r of chosen) {
    if (r.use.kind !== 'extra') continue
    const name = r.name.trim()
    if (live(next.extras ?? []).some((x) => x.name.toLowerCase() === name.toLowerCase())) continue
    next = addExtra(next, { name, shop: shop.trim(), aisle: r.use.aisle }, now, makeId())
    added++
  }
  return { data: noteShop(next, shop, now, makeId), ticked, added }
}
