import { useState } from 'react'
import type { JSX } from 'react'
import type { BookingInput } from './bookings.ts'

export interface EmailPasteProps {
  /** Asks Gemini about the email. Null when there is no Gemini key. Rejects with a message to show. */
  readEmail: ((email: string) => Promise<Partial<BookingInput>>) | null
  onFill: (fields: Partial<BookingInput>) => void
}

export const NO_KEY_TEXT = 'To fill this in from an email, add your own Gemini key in Settings. Without a key, type the details in the form below.'
export const FILLED_TEXT = 'Filled in from the email. Check each box before you save.'
export const PASTE_FIRST = 'Paste the email into the box first.'

export function EmailPaste(props: EmailPasteProps): JSX.Element {
  const [text, setText] = useState('')
  const [reading, setReading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const read = async () => {
    if (props.readEmail === null) return
    if (text.trim() === '') { 
      setStatus(PASTE_FIRST); 
      return 
    }
    setReading(true)
    try {
      const fields = await props.readEmail(text)
      props.onFill(fields)
      setStatus(FILLED_TEXT)
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e))
    } finally {
      setReading(false)
    }
  }

  return (
    <details className="email-paste">
      <summary>Fill in from an email</summary>
      <label htmlFor="booking-email">Booking confirmation email</label>
      <textarea 
        id="booking-email" 
        rows={4} 
        value={text}
        onChange={(e) => { setText(e.target.value); setStatus(null) }}
      />
      {props.readEmail === null ? (
        <p>{NO_KEY_TEXT}</p>
      ) : (
        <>
          <button 
            type="button" 
            className="secondary"
            onClick={read}
            disabled={reading}
          >
            {reading ? 'Reading…' : 'Read the email'}
          </button>
          {status && <p role="status">{status}</p>}
        </>
      )}
    </details>
  )
}
