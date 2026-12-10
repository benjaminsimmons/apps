import { useState } from 'react'
import type { JSX } from 'react'
import { claudeUrl } from '../shared/askClaude.ts'
import { IMPORT_EXAMPLE } from '../trip/importFile.ts'

export interface TripTransferViewProps {
  onExport: () => void
  /** The number of trips restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** The trip and its number of bookings, or null when the text could not be imported (the page shows why). */
  onImport: (text: string) => { tripId: string; count: number } | null
}

export const CLAUDE_PROMPT: string = [
  'Search my email for the booking confirmations for one trip: flights, places to stay, trains, car hire and tickets.',
  'Write the trip as JSON in exactly this format, with one entry in bookings for each booking, and reply with only the JSON:',
  IMPORT_EXAMPLE,
  'Use type flight, stay, train, car, activity or other. Write dates as YYYY-MM-DD and times as HH:MM in 24-hour time. Set booked to false for anything not booked yet.'
].join('\n')

export function TripTransferView(props: TripTransferViewProps): JSX.Element {
  const [restoreFile, setRestoreFile] = useState<{ text: string; name: string } | null>(null)
  const [importText, setImportText] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  const handleRestoreFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      setRestoreFile({ text, name: file.name })
    } catch {
      setStatus('Failed to read file')
    } finally {
      event.target.value = ''
    }
  }

  const handleRestore = () => {
    if (!restoreFile) return
    const count = props.onRestore(restoreFile.text)
    if (count !== null) {
      setStatus(count === 1 ? 'Backup restored: 1 trip.' : `Backup restored: ${count} trips.`)
    }
    setRestoreFile(null)
  }

  const handleCancelRestore = () => {
    setRestoreFile(null)
  }

  const handleImport = () => {
    if (!importText.trim()) return
    const result = props.onImport(importText)
    if (result) {
      setStatus(result.count === 1 ? 'Trip imported with 1 booking.' : `Trip imported with ${result.count} bookings.`)
      setImportText('')
    }
  }

  const handleCopyPrompt = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API not available')
      }
      await navigator.clipboard.writeText(CLAUDE_PROMPT)
      setStatus('Prompt copied. Paste it into Claude.')
    } catch {
      setStatus('Copying did not work. Use Open Claude instead.')
    }
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      
      {status && <p role="status">{status}</p>}
      
      <h2>Back up</h2>
      <p>Download a copy of every trip, with its bookings and to-dos. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onExport}>Download backup</button>
      
      <h2>Restore a backup</h2>
      <p>Every trip in the backup comes back as it was. Trips you have here that are not in the backup are kept.</p>
      <label htmlFor="trip-restore-file">Choose a backup file</label>
      <input 
        id="trip-restore-file" 
        type="file" 
        accept=".json,application/json"
        onChange={handleRestoreFileChange}
      />
      
      {restoreFile && (
        <div className="confirm">
          <p>Restore the trips in {restoreFile.name}?</p>
          <button type="button" onClick={handleRestore}>Restore backup</button>
          <button type="button" onClick={handleCancelRestore} className="secondary">Cancel</button>
        </div>
      )}
      
      <h2>Import a trip</h2>
      <p>Paste a trip written in the import format, for example by Claude after reading your booking emails.</p>
      <label htmlFor="trip-import">Paste to import</label>
      <textarea 
        id="trip-import" 
        rows={6} 
        value={importText}
        onChange={(e) => setImportText(e.target.value)}
      />
      <button type="button" onClick={handleImport}>Import trip</button>
      
      <details>
        <summary>The import format</summary>
        <pre>{IMPORT_EXAMPLE}</pre>
        <p>type is flight, stay, train, car, activity or other. Dates are year-month-day and times are 24-hour, such as 07:40. Set booked to false for anything still to book.</p>
      </details>
      
      <h2>Ask Claude to bring bookings in</h2>
      <p>Claude can read your booking emails and write them in the import format. Copy the prompt, give it to Claude, then paste Claude's answer into the box above.</p>
      <button type="button" onClick={handleCopyPrompt}>Copy prompt for Claude</button>
      <a href={claudeUrl(CLAUDE_PROMPT)} target="_blank" rel="noreferrer">Open Claude</a>
    </section>
  )
}
