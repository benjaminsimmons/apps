import { useState, type ChangeEvent, type JSX } from 'react'
import { siteUrl } from '../shared/appAddress.ts'

export interface RetirementTransferViewProps {
  onBackup: () => void
  onSpreadsheet: () => void
  /** The number of scenarios restored, or null when the file is not a backup (`message` then says why). */
  onRestore: (text: string) => number | null
  message: string
}

export function RetirementTransferView(props: RetirementTransferViewProps): JSX.Element {
  const [waiting, setWaiting] = useState<{ name: string; text: string } | null>(null)
  const [restored, setRestored] = useState<number | null>(null)
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    setRestored(null)
    file.text().then((text) => setWaiting({ name: file.name, text }), () => undefined)
  }
  const restore = () => {
    if (waiting === null) return
    setRestored(props.onRestore(waiting.text))
    setWaiting(null)
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      <h2>Export to a spreadsheet</h2>
      <p>Download every scenario and its answer, one row each, to open in Excel, Numbers or Google Sheets.</p>
      <button type="button" onClick={props.onSpreadsheet}>Export to a spreadsheet</button>
      <h2>Back up</h2>
      <p>Download a copy of every scenario that this app can restore. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onBackup}>Download backup</button>
      <h2>Restore a backup</h2>
      <p>Every scenario in the backup comes back as it was. Scenarios you have here that are not in the backup are kept.</p>
      <label htmlFor="retirement-restore-file">Choose a backup file</label>
      <input id="retirement-restore-file" type="file" accept=".json,application/json" onChange={pick} />
      {waiting !== null && (
        <div className="confirm">
          <p>{'Restore the scenarios in ' + waiting.name + '?'}</p>
          <button type="button" onClick={restore}>Restore backup</button>
          <button type="button" className="secondary" onClick={() => setWaiting(null)}>Cancel</button>
        </div>
      )}
      {props.message !== '' && <p role="alert" className="message">{props.message}</p>}
      {restored !== null && <p role="status">{'Backup restored: ' + restored + (restored === 1 ? ' scenario.' : ' scenarios.')}</p>}
      <h2>For AI assistants and other apps</h2>
      <p>This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:</p>
      <a href={siteUrl('schemas/retirement.schema.json')} target="_blank" rel="noreferrer">The file format (JSON Schema)</a>
    </section>
  )
}
