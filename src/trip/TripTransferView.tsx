import { useState, type ChangeEvent, type JSX, type ReactNode } from 'react'
import { claudeUrl } from '../shared/askClaude.ts'
import { IMPORT_EXAMPLE } from './importFile.ts'
import { siteUrl } from '../shared/appAddress.ts'

export const IMPORT_EMPTY = 'Paste a trip into the box first.'
const COPY_FAILED = 'Copying did not work. Use Open Claude instead.'

export const CLAUDE_PROMPT = [
  'Search my email for the booking confirmations for one trip: flights, places to stay, trains, car hire and tickets.',
  'Write the trip as JSON in exactly this format, with one entry in bookings for each booking, and reply with only the JSON:',
  IMPORT_EXAMPLE,
  'Use type flight, stay, train, car, activity or other. Give a stay its check-out date as endDate when the email says it, no later than the last day of the trip, and leave endDate out of everything else. Give the total price as cost, a number with no symbol, only when it is in Australian dollars. Write dates as YYYY-MM-DD and times as HH:MM in 24-hour time. Set booked to false for anything not booked yet.'
].join('\n')

export interface TripTransferViewProps {
  onExport: () => void
  /** The number of trips restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** The trip and its number of bookings, or null when the text could not be imported (the page shows why). */
  onImport: (text: string) => { tripId: string; count: number } | null
  /** Why the last restore or import failed (the page's message), or '' when nothing failed. */
  message: string
  /** The "Ask an AI" panel, shown first on the page when given. */
  aiPanel?: ReactNode
}

type Spot = 'restore' | 'import' | 'copy'

interface Result {
  at: Spot
  text: string | null
  failed: boolean
}

export function TripTransferView(props: TripTransferViewProps): JSX.Element {
  const [waiting, setWaiting] = useState<{ name: string; text: string } | null>(null)
  const [result, setResult] = useState<Result | null>(null)

  function line(at: Spot): JSX.Element | null {
    if (result === null || result.at !== at) return null
    if (!result.failed) return <p role="status">{result.text}</p>
    const text = result.text ?? props.message
    return text === '' ? null : <p role="alert" className="message">{text}</p>
  }

  function pickBackup(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]
    if (!file) return

    file.text().then(text => {
      setWaiting({ name: file.name, text })
    })

    event.target.value = ''
  }

  function confirmRestore(): void {
    if (waiting === null) return
    const count = props.onRestore(waiting.text)
    setWaiting(null)
    setResult({
      at: 'restore',
      text: count === 1 ? 'Backup restored: 1 trip.' : `Backup restored: ${count} trips.`,
      failed: count === null
    })
  }

  function cancelRestore(): void {
    setWaiting(null)
  }

  function importTrip(): void {
    const box = document.getElementById('trip-import') as HTMLTextAreaElement
    const text = box.value.trim()
    
    if (text === '') {
      setResult({ at: 'import', text: IMPORT_EMPTY, failed: true })
      return
    }
    
    const resultData = props.onImport(text)
    if (resultData === null) {
      setResult({ at: 'import', text: null, failed: true })
      return
    }
    
    box.value = ''
    setResult({
      at: 'import',
      text: resultData.count === 1 ? 'Trip imported with 1 booking.' : `Trip imported with ${resultData.count} bookings.`,
      failed: false
    })
  }

  function copyPrompt(): void {
    const copied = (text: string) => setResult({ at: 'copy', text, failed: false })
    if (!navigator.clipboard) { copied(COPY_FAILED); return }
    navigator.clipboard.writeText(CLAUDE_PROMPT).then(() => copied('Prompt copied. Paste it into Claude.'), () => copied(COPY_FAILED))
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      {props.aiPanel}
      
      <h2>Back up</h2>
      <p>Download a copy of every trip, with its bookings, to-dos and packing list. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onExport}>Download backup</button>
      
      <h2>For AI assistants and other apps</h2>
      <p>This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:</p>
      <a href={siteUrl('schemas/trip.schema.json')} target="_blank" rel="noreferrer">The file format (JSON Schema)</a>
      
      <h2>Restore a backup</h2>
      <p>Every trip in the backup comes back as it was. Trips you have here that are not in the backup are kept.</p>
      <label htmlFor="trip-restore-file">Choose a backup file</label>
      <input id="trip-restore-file" type="file" accept=".json,application/json" onChange={pickBackup} />
      
      {waiting !== null && (
        <div className="confirm">
          <p>Restore the trips in {waiting.name}?</p>
          <button type="button" onClick={confirmRestore}>Restore backup</button>
          <button type="button" onClick={cancelRestore} className="secondary">Cancel</button>
        </div>
      )}
      
      {line('restore')}
      
      <h2>Import a trip</h2>
      <p>Paste a trip written in the import format, for example by Claude after reading your booking emails.</p>
      <div className="trip-import">
        <label htmlFor="trip-import">Paste to import</label>
        <textarea id="trip-import" rows={6}></textarea>
        <button type="button" onClick={importTrip}>Import trip</button>
        {line('import')}
        <details>
          <summary>The import format</summary>
          <pre>{IMPORT_EXAMPLE}</pre>
          <p>type is flight, stay, train, car, activity or other. Dates are year-month-day and times are 24-hour, such as 07:40. Set booked to false for anything still to book. A stay can have endDate, its check-out day, after its date and no later than the trip's last day. cost is a number in Australian dollars, with no symbol. Leave out either when you do not know it.</p>
        </details>
      </div>
      
      <h2>Ask Claude to bring bookings in</h2>
      <p>Claude can read your booking emails and write them in the import format. Copy the prompt, give it to Claude, then paste Claude's answer into the box above.</p>
      <div className="choices">
        <button type="button" onClick={copyPrompt}>Copy prompt for Claude</button>
        <a href={claudeUrl(CLAUDE_PROMPT)} target="_blank" rel="noreferrer">Open Claude</a>
      </div>
      {line('copy')}
    </section>
  )
}
