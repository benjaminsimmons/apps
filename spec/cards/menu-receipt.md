# menu receipt.ts

**File:** `src/menu/receipt.ts`
**Tests:** `tests/menu-receipt.test.ts`
**Depends on:** `src/shared/records.ts`, `src/menu/types.ts`, `src/menu/match.ts`, `src/menu/shopping.ts`, `src/menu/week.ts`, `src/menu/extras.ts`, `src/menu/shops.ts`

## Purpose
Reads a supermarket receipt's pasted text with code alone and saves what was bought, after the household checks it
("Menu planner: scan a supermarket receipt to load ingredients"): each line ticks off a shopping list item or becomes a new extra item at the receipt's shop. Pure logic.

## Interface
```ts
export const RECEIPT_EMPTY = "Paste the receipt's text first."
export const RECEIPT_NOTHING = 'No items were found in that. Paste the lines with the things you bought.'
export const SAVE_NOTHING = 'Choose at least one line to save.'
export interface ReadReceipt { shop: string; items: string[] }
export type ReceiptUse = { kind: 'have'; key: string } | { kind: 'extra'; aisle: Aisle } | { kind: 'skip' }
export interface ReceiptRow { name: string; use: ReceiptUse }
export function readReceipt(text: string, shops: string[]): ReadReceipt
export function toBuy(data: MenuData): { key: string; name: string }[]
export function receiptRows(items: string[], data: MenuData): ReceiptRow[]
export function saveReceipt(data: MenuData, rows: ReceiptRow[], shop: string, now: Date, makeId: () => string): { data: MenuData; ticked: number; added: number }
```

## Rules
- **imports**: `live, touch` from `../shared/records.ts`, `MenuError, WEEK_ID` from `./types.ts`, `matchItem` from `./match.ts`, `shoppingList` from `./shopping.ts`, `currentWeek` from `./week.ts`, `addExtra` from `./extras.ts` and `noteShop` from `./shops.ts`, plus types.
- **read**: blank text throws `RECEIPT_EMPTY`. The shop is the first of `shops` named in the text as a whole word, case ignored (`COLESLAW` does not name Coles), else `''`. Each line, spaces collapsed, is dropped when it names a payment, total or the shop's details (subtotal, total, GST, tax, EFTPOS, Visa, Mastercard, Amex, debit, credit, card, cash, change, balance, saving(s), saved, discount, rounding, receipt, invoice, ABN, tel, phone, thank, www, http, member, points) or the shop found. Otherwise a leading barcode (5 or more digits), a leading quantity (`2 x`, `2x`, `3 @ 1.50`), every trailing price (`7.99`, `$7.99`, `-1.00`, with an optional tax letter or `*`) and a trailing unit price (` @ 2.50/kg`) are taken off; a line left with fewer than two letters is dropped; a line in capitals becomes sentence case (`BEEF MINCE 500G` → `Beef mince 500g`). Each item is kept once (case ignored), in order; none throws `RECEIPT_NOTHING`.
- **to-buy**: `toBuy` gives `{ key, name }` for every item still to buy on this week's shopping list, in list order (`shoppingList`).
- **rows**: `receiptRows` matches each item to `toBuy` keys with `matchItem`: a match gives `{ kind: 'have', key }`, else `{ kind: 'extra', aisle: 'other' }`.
- **save**: rows left out (`skip`) or with a blank name are ignored; none left throws `SAVE_NOTHING`. With a week, each `have` key not yet in `week.have` is added, the week stamped with `touch` only when one was. Each `extra` row is saved with `addExtra` (name trimmed, `shop` trimmed, its aisle, an id from `makeId`), unless a live extra item has that name (case ignored). Then `noteShop(data, shop)`. Gives the data, how many keys were added (`ticked`) and how many extra items (`added`). Never changes `data`.

## Out of scope
Gemini (`receiptAi.ts`) and the screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
