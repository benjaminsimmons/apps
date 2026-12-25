import { useContext, useEffect, useState, type JSX } from 'react'
import type { AttachmentFolder } from './attachments.ts'
import { AttachmentKeyContext, AttachmentStoreContext } from './attachContext.ts'

export interface AttachmentBoxProps {
  /** The file box's id, which its label points to. */
  id: string
  /** The field's name, shown as the label. */
  name: string
  /** What the record has saved: its folder's link or path, or ''. */
  saved: string
  /** Called with the folder's link or path once files are attached, so the record keeps it. */
  onChange: (ref: string) => void
}

/** An attachment field: the files in the record's own folder, a link to the folder, and a box to add more. */
export function AttachmentBox({ id, name, saved, onChange }: AttachmentBoxProps): JSX.Element {
  const store = useContext(AttachmentStoreContext)
  const key = useContext(AttachmentKeyContext)
  const [folder, setFolder] = useState<AttachmentFolder | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'adding'>('loading')
  const [error, setError] = useState('')
  const recordId = key?.id ?? ''
  const title = key?.title ?? ''

  useEffect(() => {
    if (store === null || recordId === '') return
    let current = true
    store.list({ id: recordId, title, ref: saved === '' ? undefined : saved }).then(
      (found) => { if (current) { setFolder(found); setState('ready') } },
      (e: unknown) => { if (current) { setError(e instanceof Error ? e.message : String(e)); setState('ready') } },
    )
    return () => { current = false }
    // The folder is found by the record's id (or the folder it already points to), so a new title alone does not look again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, recordId])

  if (store === null || key === null) {
    return (
      <>
        <label htmlFor={id}>{name}</label>
        <div className="attach-box">
          <input id={id} type="file" disabled aria-describedby={id + '-note'} />
          <p id={id + '-note'}>{saved === '' ? 'To attach files, save your data in Google Drive or a folder you chose (Settings).' : 'Files are kept at ' + saved + '. To add more, save your data in Google Drive or a folder you chose (Settings).'}</p>
        </div>
      </>
    )
  }
  const add = async (files: File[]) => {
    if (files.length === 0) return
    setState('adding')
    setError('')
    try {
      const next = await store.add({ ...key, ref: saved === '' ? undefined : saved }, files)
      setFolder(next)
      if (next.ref !== saved) onChange(next.ref)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setState('ready')
    }
  }
  return (
    <>
      <label htmlFor={id}>{name}</label>
      <div className="attach-box">
        {state === 'loading' && <p role="status">Looking for attached files…</p>}
        {state !== 'loading' && (folder === null || folder.files.length === 0) && <p>No files attached yet.</p>}
        {folder !== null && folder.files.length > 0 && (
          <ul aria-label={name + ' files'}>
            {folder.files.map((f) => <li key={f.name}><a href={f.href} target="_blank" rel="noopener noreferrer">{f.name}</a></li>)}
          </ul>
        )}
        {folder !== null && (folder.href === null
          ? <p>Kept in {folder.ref}</p>
          : <a href={folder.href} target="_blank" rel="noopener noreferrer">Open {name} folder in {store.label}</a>)}
        <input id={id} type="file" multiple disabled={state === 'adding'} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void add(files) }} />
        {state === 'adding' && <p role="status">Attaching to {store.label}…</p>}
        {error !== '' && <p role="alert">{error}</p>}
      </div>
    </>
  )
}
