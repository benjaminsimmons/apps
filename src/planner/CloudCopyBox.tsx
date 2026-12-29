import { useState, type FormEvent, type JSX } from 'react'
import type { CloudCopySettings, CloudRead } from './cloudCopy.ts'
import { CLOUD_FILE } from './agentCopies.ts'

/** Shown before the token is saved. */
export const TOKEN_WHERE = 'The token is saved in this browser on this device only. Anyone who can open this browser can use it. Make a fine-grained token that can only read the contents of this one repository.'

export interface CloudCopyBoxProps {
  /** The saved repository and token, or null when Planner reads no cloud copy. */
  settings: CloudCopySettings | null
  /** How the last read went, or null when it has not been read yet. */
  read?: CloudRead | null
  /** True while the tasks are kept in this browser only, when the cloud copy is not read. */
  paused?: boolean
  /** Saves the settings; null forgets them. */
  onSave: (settings: CloudCopySettings | null) => void
}

/** The Settings section for the copy a Claude cloud session keeps in GitHub ("Planner: merge a cloud session's copy from a private GitHub repo"). */
export function CloudCopyBox(props: CloudCopyBoxProps): JSX.Element {
  const read = props.read ?? null
  const [repo, setRepo] = useState(props.settings?.repo ?? '')
  const [token, setToken] = useState('')
  const [status, setStatus] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo.trim())) { setStatus('Write the repository as owner/name.'); return }
    if (token.trim() === '') { setStatus('Paste the token into the box first.'); return }
    props.onSave({ repo: repo.trim(), token: token.trim() })
    setToken('')
    setStatus('Saved.')
  }

  const remove = () => {
    props.onSave(null)
    setRepo('')
    setToken('')
    setStatus('Removed. Planner no longer reads the cloud copy.')
  }

  return (
    <section className="cloud-copy" aria-labelledby="cloud-copy-title">
      <h2 id="cloud-copy-title">Claude in the cloud</h2>
      <p>
        Claude in a cloud session, such as on your phone, cannot change your files in Google Drive. Instead it saves its
        changes to {CLOUD_FILE} in a private GitHub repository. Planner reads that file each time it loads or syncs and
        merges it in, the most recent change winning. Planner never changes it.
      </p>
      {props.settings !== null && <p role="status">{props.paused === true ? 'Planner is not reading the cloud copy from ' + props.settings.repo + ' while your tasks are saved in this browser only.' : 'Planner reads the cloud copy from ' + props.settings.repo + '.'}</p>}
      {props.settings !== null && read !== null && <p role={read.ok ? 'status' : 'alert'} className={read.ok ? undefined : 'message'}>{read.message}</p>}
      <form className="key-form" onSubmit={save}>
        <label htmlFor="cloud-repo">Repository for the cloud copy</label>
        <input id="cloud-repo" type="text" autoComplete="off" placeholder="owner/name" value={repo} onChange={(e) => setRepo(e.target.value)} />
        <label htmlFor="cloud-token">A GitHub token that can read it</label>
        <input id="cloud-token" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
        <p className="hint">{TOKEN_WHERE}</p>
        <button type="submit">Save</button>
        {props.settings !== null && <button type="button" className="danger" onClick={remove}>Remove</button>}
      </form>
      {status !== '' && <p role="status">{status}</p>}
    </section>
  )
}
