import { useContext, useState, type FormEvent, type JSX } from 'react'
import { Icon } from '../shared/Icon.tsx'
import { TopBar as SharedTopBar, type SaveState } from '../shared/TopBar.tsx'
import { useSyncStatus } from '../shared/syncStatus.ts'
import { routeHash } from '../shared/router.ts'
import { PartsContext } from './appParts.ts'

export interface TopBarProps {
  menuOpen: boolean
  onMenu: () => void
  saveState: SaveState
  /** The search being shown, or '' when none. The box starts with this text. */
  query: string
  onSearch: (query: string) => void
  /** Opens Advanced search with the box's text; the Advanced button shows only when this is given. */
  onAdvanced?: (query: string) => void
  /** Reads the saved file again now; resolves to a short note such as `Updated`. */
  onRefresh: () => Promise<string>
}

export function TopBar(props: TopBarProps): JSX.Element {
  const { onAdvanced } = props
  const parts = useContext(PartsContext)
  // With a folder, Google Drive or OneDrive the shared bar shows Sync, which also reads the file again.
  const syncs = useSyncStatus().sync !== null
  const [text, setText] = useState(props.query)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [seen, setSeen] = useState(props.query)
  if (props.query !== seen) {
    setSeen(props.query)
    setText(props.query)
  }
  const submit = (event: FormEvent) => { event.preventDefault(); props.onSearch(text) }
  const refresh = () => {
    setBusy(true)
    setNote('')
    props.onRefresh().then((said) => {
      setBusy(false)
      setNote(said)
      window.setTimeout(() => setNote(''), 4000)
    })
  }
  return (
    <SharedTopBar menuOpen={props.menuOpen} onMenu={props.onMenu} saveState={props.saveState}
      brand={parts?.name ?? 'Planner'} brandHref={routeHash({ app: parts?.app ?? 'planner', view: parts?.home ?? 'my-day' })} controls="planner-menu">
      <form role="search" className="search" onSubmit={submit}>
        <label htmlFor="search" className="sr-only">Search tasks</label>
        <Icon name="search" />
        <input id="search" type="search" autoComplete="off" placeholder="Search tasks" value={text} onChange={(e) => setText(e.target.value)} />
        {onAdvanced !== undefined && (
          <button type="button" className="secondary advanced-open" aria-label="Advanced search" onClick={() => onAdvanced(text)}>Advanced</button>
        )}
      </form>
      {!syncs && <button type="button" className="refresh" onClick={refresh} disabled={busy}>Refresh</button>}
      {!syncs && <span className="refresh-note" role="status">{note}</span>}
    </SharedTopBar>
  )
}
