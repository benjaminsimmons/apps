import { useState, type ChangeEvent, type JSX, type ReactNode } from 'react'
import type { Restored } from './transfer.ts'
import { siteUrl } from '../shared/appAddress.ts'

const counted = ({ meals, snacks }: Restored): string =>
  meals + (meals === 1 ? ' meal' : ' meals') + (snacks === 0 ? '' : ' and ' + snacks + (snacks === 1 ? ' freezer snack' : ' freezer snacks'))

export interface MenuTransferViewProps {
  onExport: () => void
  /** How many meals and freezer snacks were restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => Restored | null
  /** Why the last restore failed (the page's message), or '' when nothing failed. */
  message: string
  /** The Ask an AI panel, shown straight after the heading; left out in tests that do not need it. */
  aiPanel?: ReactNode
}

export function MenuTransferView(props: MenuTransferViewProps): JSX.Element {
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
    setResult(n === null ? { text: '', failed: true } : { text: 'Backup restored: ' + counted(n) + '.', failed: false })
  }
  const line = result === null ? null : result.failed
    ? (props.message === '' ? null : <p role="alert" className="message">{props.message}</p>)
    : <p role="status">{result.text}</p>
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      {props.aiPanel}
      <h2>Back up</h2>
      <p>Download a copy of every meal, this week's plan, your saved weeks and your freezer snacks. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onExport}>Download backup</button>
      <h2>For AI assistants and other apps</h2>
      <p>This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:</p>
      <a href={siteUrl('schemas/menu.schema.json')} target="_blank" rel="noreferrer">The file format (JSON Schema)</a>
      <h2>Restore a backup</h2>
      <p>Every meal, saved week and freezer snack in the backup comes back as it was, and so does its week. Any you have here that are not in the backup are kept.</p>
      <label htmlFor="menu-restore-file">Choose a backup file</label>
      <input id="menu-restore-file" type="file" accept=".json,application/json" onChange={pickBackup} />
      {waiting !== null && (
        <div className="confirm">
          <p>{'Restore the meals, week, saved weeks and freezer snacks in ' + waiting.name + '?'}</p>
          <button type="button" onClick={restore}>Restore backup</button>
          <button type="button" className="secondary" onClick={() => setWaiting(null)}>Cancel</button>
        </div>
      )}
      {line}
    </section>
  )
}
