import { useState, type FormEvent, type JSX } from 'react'
import { MenuError } from './types.ts'
import { RECEIPT_EMPTY, readReceipt, type ReceiptRow } from './receipt.ts'
import { ReceiptPhoto } from './ReceiptPhoto.tsx'
import { dataUrlFile } from '../shared/geminiFiles.ts'
import type { GeminiFile } from '../shared/gemini.ts'
import { GEMINI_NOTHING, GEMINI_NOTHING_IN_PHOTO, parseReceiptReply, receiptPrompt } from './receiptAi.ts'
import { ReceiptReview } from './ReceiptReview.tsx'

export interface ReceiptViewProps {
  /** The shop list (`shopNames`). */
  shops: string[]
  /** The things still to buy on this week's shopping list (`toBuy`). */
  toBuy: { key: string; name: string }[]
  hasGeminiKey: boolean
  /** Sends a prompt, and any files, to Gemini and gives its reply; throws an error whose message is shown. */
  ask: (prompt: string, files?: GeminiFile[]) => Promise<string>
  /** Opens a chosen photo (`ReceiptPhoto`); tests pass a stand-in. */
  openPhoto?: (file: Blob) => Promise<string>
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
  const [photoError, setPhotoError] = useState('')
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
  const askGemini = async (asked: Promise<string>, nothing: string, say: (problem: string) => void) => {
    setError('')
    setPhotoError('')
    setBusy(true)
    try {
      const receipt = parseReceiptReply(await asked)
      if (receipt === null) say(nothing)
      else show(receipt.shop, receipt.items)
    } catch (e) {
      say(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const readWithGemini = () => {
    if (text.trim() === '') { setError(RECEIPT_EMPTY); return }
    void askGemini(props.ask(receiptPrompt(text, props.shops)), GEMINI_NOTHING, setError)
  }
  const readPhoto = (photo: string) => {
    const file = dataUrlFile(photo)
    if (file !== null) void askGemini(props.ask(receiptPrompt(null, props.shops), [file]), GEMINI_NOTHING_IN_PHOTO, setPhotoError)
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
      <p className="subtitle">After shopping, paste the text of your receipt, or read a photo of it with your own Gemini key. After you check each line, the app ticks off what you bought on this week's shopping list and saves anything new as an extra item.</p>
      {done !== '' && <p role="status">{done}</p>}
      {read !== null ? (
        <ReceiptReview shop={read.shop} rows={read.rows} shops={props.shops} toBuy={props.toBuy} onSave={save} onBack={() => setRead(null)} />
      ) : (
        <form className="receipt-read" onSubmit={readWithCode}>
          {props.hasGeminiKey && <ReceiptPhoto problem={photoError} busy={busy} onRead={readPhoto} open={props.openPhoto} />}
          <div className="field">
            <label htmlFor="receipt-text">Receipt text</label>
            <textarea id="receipt-text" rows={8} aria-describedby="receipt-hint" value={text} onChange={(e) => setText(e.target.value)} />
            <p id="receipt-hint" className="hint">On a phone, open a photo of the receipt, select its text and copy it (Live Text on an iPhone, Google Lens on Android), then paste it here. Or type the lines.</p>
          </div>
          {error !== '' && <p role="alert" className="message">{error}</p>}
          <div className="actions">
            <button type="submit">Read the text</button>
            {props.hasGeminiKey && (
              <button type="button" className="secondary" aria-describedby="receipt-gemini-hint" disabled={busy} onClick={readWithGemini}>
                {busy ? 'Asking Gemini…' : 'Read the text with Gemini'}
              </button>
            )}
          </div>
          {props.hasGeminiKey
            ? <p id="receipt-gemini-hint" className="hint">Sends only the receipt's text and your shop names to Google.</p>
            : <p className="hint">With your own Gemini key in Settings, Gemini can read a photo of the receipt, or messy text.</p>}
        </form>
      )}
    </section>
  )
}
