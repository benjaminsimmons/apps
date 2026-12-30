import { useState, type ChangeEvent, type JSX } from 'react'
import { readImageFile } from '../shared/imageFile.ts'

/** The most characters of a photo sent: enough for the small print on a long receipt. */
export const PHOTO_LIMIT = 4_000_000

export interface ReceiptPhotoProps {
  /** Why the last photo could not be read, or `''`. */
  problem: string
  /** True while Gemini is reading. */
  busy: boolean
  /** Reads the photo, a PNG or JPEG data URL. */
  onRead: (photo: string) => void
  /** Opens a chosen file as a data URL; left out, `readImageFile(file, PHOTO_LIMIT)`. Tests pass a stand-in. */
  open?: (file: Blob) => Promise<string>
}

/** Takes or chooses a photo of a receipt, shows it, and sends it to be read only when the button is pressed. */
export function ReceiptPhoto({ problem, busy, onRead, open }: ReceiptPhotoProps): JSX.Element {
  const [photo, setPhoto] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState('')
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    // So the same file can be chosen again.
    event.target.value = ''
    setPhoto(null)
    setFailed('')
    setOpening(true)
    const read = open ?? ((f: Blob) => readImageFile(f, PHOTO_LIMIT))
    read(file).then(
      (url) => { setOpening(false); setPhoto(url) },
      (error: unknown) => { setOpening(false); setFailed(error instanceof Error ? error.message : String(error)) },
    )
  }
  return (
    <div className="field receipt-photo">
      <label htmlFor="receipt-photo">Photo of the receipt</label>
      <input id="receipt-photo" type="file" accept="image/*" aria-describedby="receipt-photo-hint" disabled={opening || busy} onChange={choose} />
      <p id="receipt-photo-hint" className="hint">Take a photo or choose one, with the whole receipt showing. Gemini reads it. The photo and your shop names go to Google only when you press the button, and the app does not keep the photo.</p>
      {opening && <p role="status">Opening the photo…</p>}
      {failed !== '' && <p role="alert" className="message">{failed}</p>}
      {photo !== null && (
        <>
          <img src={photo} alt="The receipt you chose" />
          {problem !== '' && <p role="alert" className="message">{problem}</p>}
          <button type="button" disabled={busy} onClick={() => onRead(photo)}>{busy ? 'Asking Gemini…' : 'Read the photo with Gemini'}</button>
        </>
      )}
    </div>
  )
}
