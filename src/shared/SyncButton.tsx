import { useState, type JSX } from 'react'
import { syncSignIn, useSyncStatus } from './syncStatus.ts'

/** Syncs with the chosen place at once; when its sign-in has run out, signs in first. Shows only when there is a place to sync to. */
export function SyncButton(): JSX.Element | null {
  const { sync, waiting } = useSyncStatus()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  if (sync === null) return null
  const press = () => {
    const signIn = syncSignIn()
    if (signIn !== null && navigator.onLine) { signIn(); return }
    setBusy(true)
    setNote('')
    void sync().then((said) => {
      setBusy(false)
      setNote(said)
      window.setTimeout(() => setNote(''), 4000)
    })
  }
  return (
    <>
      <button type="button" className={waiting ? 'refresh waiting' : 'refresh'} aria-label="Sync now" onClick={press} disabled={busy}>Sync</button>
      <span className="refresh-note" role="status">{note}</span>
    </>
  )
}
