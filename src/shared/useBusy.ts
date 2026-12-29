/** One thing at a time, with what is happening and what went wrong in words. */
import { useState } from 'react'

export interface Busy { busy: boolean; status: string; error: string; run(work: () => Promise<void>, working: string, done: string, after?: () => void): void }

export function useBusy(): Busy {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const run: Busy['run'] = (work, working, done, after) => {
    setBusy(true); setStatus(working); setError('')
    work().then(
      () => { setStatus(done); setBusy(false); after?.() },
      (e: unknown) => { setStatus(''); setError(e instanceof Error ? e.message : String(e)); setBusy(false) },
    )
  }
  return { busy, status, error, run }
}
