import { useId, useState, type FormEvent, type JSX } from 'react'
import type { Choice, ShareItem } from './shareParts.ts'

export interface PersonShareProps {
  items: ShareItem[]
  extras: ShareItem[]
  choice: Choice
  decide: boolean
  /** Who decides on this person's changes already, or ''; then there is nothing to choose about that. */
  decidedBy: string
  busy: boolean
  button: string
  onSave: (choice: Choice, decide: boolean) => void
}

/** What one other person gets, and whose changes count. */
export function PersonShare(props: PersonShareProps): JSX.Element {
  const [all, setAll] = useState(props.choice.all)
  const [keys, setKeys] = useState(props.choice.keys)
  const [decide, setDecide] = useState(props.decide)
  const name = useId()
  const tick = (key: string, on: boolean) => setKeys((now) => (on ? [...now.filter((k) => k !== key), key] : now.filter((k) => k !== key)))
  const box = ({ key, label }: ShareItem, on: boolean) => (
    <label key={key}><input type="checkbox" checked={on} disabled={on && !keys.includes(key)} onChange={(e) => tick(key, e.target.checked)} /> {label}</label>
  )
  const submit = (event: FormEvent) => { event.preventDefault(); props.onSave({ all, keys }, decide) }
  return (
    <form className="person-share" onSubmit={submit}>
      <fieldset>
        <legend>What they get</legend>
        <label><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Everything, and anything I add later</label>
        <div className="share-items">{props.items.map((i) => box(i, all || keys.includes(i.key)))}</div>
        {props.extras.length > 0 && (
          <>
            <p>These are shared only when you tick them:</p>
            {props.extras.map((i) => box(i, keys.includes(i.key)))}
          </>
        )}
        <p>They never get what you leave unticked. If you untick something later, they keep the copy they have and it stops being updated.</p>
      </fieldset>
      <fieldset>
        <legend>Whose changes count</legend>
        {props.decidedBy !== '' && !props.decide ? <p>{props.decidedBy + ' decides on your changes. Theirs come straight in here.'}</p> : (
          <>
            <label><input type="radio" name={name} checked={!decide} onChange={() => setDecide(false)} /> Both of ours: the newest change wins</label>
            <label><input type="radio" name={name} checked={decide} onChange={() => setDecide(true)} /> I decide on their changes: each waits until I accept or refuse it</label>
          </>
        )}
      </fieldset>
      <button type="submit" disabled={props.busy}>{props.button}</button>
    </form>
  )
}
