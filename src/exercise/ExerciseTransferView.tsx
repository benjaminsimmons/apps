import { useState, type ChangeEvent, type JSX, type ReactNode } from 'react'
import { siteUrl } from '../shared/appAddress.ts'

export interface ExerciseTransferViewProps {
  onExport: () => void
  /** The number of exercises restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** Why the last restore failed (the page's message), or '' when nothing failed. */
  message: string
  /** The Ask an AI panel, shown straight after the heading; left out in tests that do not need it. */
  aiPanel?: ReactNode
}

export function ExerciseTransferView(props: ExerciseTransferViewProps): JSX.Element {
  const [waiting, setWaiting] = useState<{ name: string; text: string } | null>(null)
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null)
  const pickBackup = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    setResult(null)
    file.text().then((text) => setWaiting({ name: file.name, text }), () => undefined)
  }
  const restore = () => {
    if (waiting === null) return
    const n = props.onRestore(waiting.text)
    setWaiting(null)
    setResult(n === null ? { text: '', failed: true } : { text: n === 1 ? 'Backup restored: 1 exercise.' : 'Backup restored: ' + n + ' exercises.', failed: false })
  }
  const line = result === null ? null : result.failed
    ? (props.message === '' ? null : <p role="alert" className="message">{props.message}</p>)
    : <p role="status">{result.text}</p>
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      {props.aiPanel}
      <h2>Back up</h2>
      <p>Download a copy of every exercise, plan and logged set. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onExport}>Download backup</button>
      <h2>For AI assistants and other apps</h2>
      <p>This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:</p>
      <a href={siteUrl('schemas/exercise.schema.json')} target="_blank" rel="noreferrer">The file format (JSON Schema)</a>
      <h2>Restore a backup</h2>
      <p>Every exercise, plan and logged set in the backup comes back as it was. Anything you have here that is not in the backup is kept.</p>
      <label htmlFor="exercise-restore-file">Choose a backup file</label>
      <input id="exercise-restore-file" type="file" accept=".json,application/json" onChange={pickBackup} />
      {waiting !== null && (
        <div className="confirm">
          <p>{'Restore the exercise plans in ' + waiting.name + '?'}</p>
          <button type="button" onClick={restore}>Restore backup</button>
          <button type="button" className="secondary" onClick={() => setWaiting(null)}>Cancel</button>
        </div>
      )}
      {line}
    </section>
  )
}
