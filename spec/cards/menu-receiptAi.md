# menu receiptAi.ts

**File:** `src/menu/receiptAi.ts`
**Tests:** `tests/menu-receiptAi.test.ts`
**Depends on:** `src/menu/receipt.ts` (a type only)

## Purpose
The words sent to Gemini to read a messy receipt's text, and how its reply is read ("Menu planner: scan a supermarket receipt to load ingredients"). Only the receipt's text and
the shop names are sent. Gemini is optional: the app reads receipts itself with `readReceipt`.

## Interface
```ts
export const GEMINI_NOTHING = 'Gemini found no items in that. Check the text, or press "Read the receipt".'
export function receiptPrompt(text: string, shops: string[]): string
export function parseReceiptReply(reply: string): ReadReceipt | null
```

## Rules
- **prompt**: these lines, joined by `\n`: `Here is the text of a supermarket receipt.`; `Reply with only a JSON object, no other text: {"shop": the shop's name, or "" when it is not clear, "items": the things bought, each once}.`; `Write each item as a plain food or product name, such as "Beef mince" or "Milk 2L", without prices, codes or quantities.`; `Leave out totals, payments, discounts and any line that is not a thing bought.`; only when there are shops, `If the shop is one of these, use this spelling: <shops joined by ", ">.`; `The receipt:`; then the text trimmed.
- **reply**: takes the text from the first `{` to the last `}` and parses it; anything that does not parse, or has no `items` array, gives null. Items are the strings, trimmed, blanks and repeats (case ignored) left out; none gives null. `shop` is the trimmed string, else `''`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { ReadReceipt } from './receipt.ts'

export const GEMINI_NOTHING = 'Gemini found no items in that. Check the text, or press "Read the receipt".'

/** The words sent to Gemini to read a receipt's text: only the text and the names on the shop list. */
export function receiptPrompt(text: string, shops: string[]): string {
  return [
    'Here is the text of a supermarket receipt.',
    'Reply with only a JSON object, no other text: {"shop": the shop\'s name, or "" when it is not clear, "items": the things bought, each once}.',
    'Write each item as a plain food or product name, such as "Beef mince" or "Milk 2L", without prices, codes or quantities.',
    'Leave out totals, payments, discounts and any line that is not a thing bought.',
    ...(shops.length > 0 ? [`If the shop is one of these, use this spelling: ${shops.join(', ')}.`] : []),
    'The receipt:',
    text.trim(),
  ].join('\n')
}

/** Gemini's reply as a read receipt, items trimmed and each once (case ignored); null when it holds no items. */
export function parseReceiptReply(reply: string): ReadReceipt | null {
  const first = reply.indexOf('{')
  const last = reply.lastIndexOf('}')
  if (first === -1 || last <= first) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(first, last + 1))
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null || !('items' in parsed) || !Array.isArray(parsed.items)) return null
  const seen = new Set<string>()
  const items: string[] = []
  for (const item of parsed.items as unknown[]) {
    if (typeof item !== 'string' || item.trim() === '' || seen.has(item.trim().toLowerCase())) continue
    seen.add(item.trim().toLowerCase())
    items.push(item.trim())
  }
  if (items.length === 0) return null
  const shop = 'shop' in parsed && typeof parsed.shop === 'string' ? parsed.shop.trim() : ''
  return { shop, items }
}
```
