# menu ReceiptView.tsx

**File:** `src/menu/ReceiptView.tsx`
**Tests:** `tests/menu-ReceiptView.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/receipt.ts`, `src/menu/receiptAi.ts`, `src/menu/ReceiptReview.tsx`

## Purpose
The "Scan a receipt" page ("Menu planner: scan a supermarket receipt to load ingredients"): paste a receipt's text, have the app (or, with a key, Gemini) read it, check each line,
then save. Reading a photo itself needs an image call that the shared Gemini code does not offer yet, so the page
asks for the text, which a phone copies off a photo.

## Interface
```ts
export interface ReceiptViewProps {
  shops: string[]
  toBuy: { key: string; name: string }[]
  hasGeminiKey: boolean
  ask: (prompt: string) => Promise<string>
  rowsFor: (items: string[]) => ReceiptRow[]
  onSave: (rows: ReceiptRow[], shop: string) => { ticked: number; added: number } | null
}
export function ReceiptView(props: ReceiptViewProps): JSX.Element
```

## Rules
- **heading**: `<section aria-labelledby="view-title">`, `<h1 id="view-title">Scan a receipt</h1>`, `<p className="subtitle">` reading `After shopping, paste the text of your receipt. After you check each line, the app ticks off what you bought on this week's shopping list and saves anything new as an extra item.`
- **read-form**: until something is read, `<form className="receipt-read">` with a `.field`: `<label htmlFor="receipt-text">Receipt text</label>`, `<textarea id="receipt-text" rows={8} aria-describedby="receipt-hint">` and `<p id="receipt-hint" className="hint">On a phone, open a photo of the receipt, select its text and copy it (Live Text on an iPhone, Google Lens on Android), then paste it here. Or type the lines.</p>`; then an error `<p role="alert" className="message">` when there is one; then `<div className="actions">` with `<button type="submit">Read the receipt</button>` and, with a key, a `secondary` `Read it with Gemini` (`aria-describedby="receipt-gemini-hint"`, disabled and reading `Asking Gemini…` while it waits). Then, with a key, `<p id="receipt-gemini-hint" className="hint">Sends only the receipt's text and your shop names to Google.</p>`, without one `<p className="hint">With your own Gemini key in Settings, Gemini can read a messy receipt too.</p>`.
- **read-with-code**: submitting runs `readReceipt(text, shops)`; its `MenuError` message is shown as the error; else the review opens with its shop and `rowsFor(items)`.
- **read-with-gemini**: blank text shows `RECEIPT_EMPTY` without asking. Else `ask(receiptPrompt(text, shops))`, read with `parseReceiptReply`: null shows `GEMINI_NOTHING`; an error shows its message; else the review opens.
- **review**: while open, `ReceiptReview` with the shop, rows, `shops` and `toBuy` takes the form's place; `Start again` goes back with the text kept.
- **save**: the review's save calls `onSave`; null keeps the review open. Else `<p role="status">` (above the form) reads `Saved. Ticked off the shopping list: <ticked>. New extra items: <added>.`, the review closes and the text empties.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type FormEvent, type JSX } from 'react'
import { MenuError } from './types.ts'
import { RECEIPT_EMPTY, readReceipt, type ReceiptRow } from './receipt.ts'
import { GEMINI_NOTHING, parseReceiptReply, receiptPrompt } from './receiptAi.ts'
import { ReceiptReview } from './ReceiptReview.tsx'

export interface ReceiptViewProps {
  /** The shop list (`shopNames`). */
  shops: string[]
  /** The things still to buy on this week's shopping list (`toBuy`). */
  toBuy: { key: string; name: string }[]
  hasGeminiKey: boolean
  /** Sends a prompt to Gemini and gives its reply; throws an error whose message is shown. */
  ask: (prompt: string) => Promise<string>
  /** The first guess for each item read (`receiptRows` with the data). */
  rowsFor: (items: string[]) => ReceiptRow[]
  /** Saves the checked lines; gives the counts, or null when it failed. */
  onSave: (rows: ReceiptRow[], shop: string) => { ticked: number; added: number } | null
}

/** The page where a receipt's text is pasted in, read by the app (or Gemini), checked line by line, then saved. */
export function ReceiptView(props: ReceiptViewProps): JSX.Element {
  const [text, setText] = useState('')
  const [read, setRead] = useState<{ shop: string; rows: ReceiptRow[] } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const show = (shop: string, items: string[]) => { setError(''); setDone(''); setRead({ shop, rows: props.rowsFor(items) }) }
  const readWithCode = (event: FormEvent) => {
    event.preventDefault()
    try {
      const receipt = readReceipt(text, props.shops)
      show(receipt.shop, receipt.items)
    } catch (e) {
      if (!(e instanceof MenuError)) throw e
      setError(e.message)
    }
  }
  const readWithGemini = async () => {
    if (text.trim() === '') { setError(RECEIPT_EMPTY); return }
    setBusy(true)
    try {
      const receipt = parseReceiptReply(await props.ask(receiptPrompt(text, props.shops)))
      if (receipt === null) setError(GEMINI_NOTHING)
      else show(receipt.shop, receipt.items)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const save = (rows: ReceiptRow[], shop: string): boolean => {
    const counts = props.onSave(rows, shop)
    if (counts === null) return false
    setDone(`Saved. Ticked off the shopping list: ${counts.ticked}. New extra items: ${counts.added}.`)
    setRead(null)
    setText('')
    return true
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Scan a receipt</h1>
      <p className="subtitle">After shopping, paste the text of your receipt. After you check each line, the app ticks off what you bought on this week's shopping list and saves anything new as an extra item.</p>
      {done !== '' && <p role="status">{done}</p>}
      {read !== null ? (
        <ReceiptReview shop={read.shop} rows={read.rows} shops={props.shops} toBuy={props.toBuy} onSave={save} onBack={() => setRead(null)} />
      ) : (
        <form className="receipt-read" onSubmit={readWithCode}>
          <div className="field">
            <label htmlFor="receipt-text">Receipt text</label>
            <textarea id="receipt-text" rows={8} aria-describedby="receipt-hint" value={text} onChange={(e) => setText(e.target.value)} />
            <p id="receipt-hint" className="hint">On a phone, open a photo of the receipt, select its text and copy it (Live Text on an iPhone, Google Lens on Android), then paste it here. Or type the lines.</p>
          </div>
          {error !== '' && <p role="alert" className="message">{error}</p>}
          <div className="actions">
            <button type="submit">Read the receipt</button>
            {props.hasGeminiKey && (
              <button type="button" className="secondary" aria-describedby="receipt-gemini-hint" disabled={busy} onClick={() => { void readWithGemini() }}>
                {busy ? 'Asking Gemini…' : 'Read it with Gemini'}
              </button>
            )}
          </div>
          {props.hasGeminiKey
            ? <p id="receipt-gemini-hint" className="hint">Sends only the receipt's text and your shop names to Google.</p>
            : <p className="hint">With your own Gemini key in Settings, Gemini can read a messy receipt too.</p>}
        </form>
      )}
    </section>
  )
}
```
