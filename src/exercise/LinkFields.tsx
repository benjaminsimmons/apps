import type { JSX } from 'react'
import type { ExerciseLink } from './types.ts'

export interface LinkFieldsProps {
  /** Starts every field id. */
  idPrefix: string
  links: ExerciseLink[]
  onChange: (links: ExerciseLink[]) => void
}

/** The boxes for an exercise's links, one pair for each, with a button to add another. */
export function LinkFields({ idPrefix, links, onChange }: LinkFieldsProps): JSX.Element {
  const change = (at: number, part: Partial<ExerciseLink>) => onChange(links.map((l, i) => (i === at ? { ...l, ...part } : l)))
  return (
    <fieldset className="link-fields">
      <legend>Links</legend>
      <p className="link-help">Such as a video showing how to do it, or a page about it. Each opens in a new tab.</p>
      {links.map((l, i) => {
        const id = idPrefix + '-link-' + String(i + 1)
        return (
          <div className="link-row" key={i}>
            <label htmlFor={id}>{'Web address ' + String(i + 1)}</label>
            <input id={id} type="text" inputMode="url" autoComplete="off" autoCapitalize="none" value={l.url} onChange={(e) => change(i, { url: e.target.value })} />
            <label htmlFor={id + '-name'}>{'Name ' + String(i + 1) + ' (optional)'}</label>
            <input id={id + '-name'} type="text" autoComplete="off" value={l.name ?? ''} onChange={(e) => change(i, { name: e.target.value })} />
            <button type="button" className="secondary" onClick={() => onChange(links.filter((_, at) => at !== i))}>{'Remove link ' + String(i + 1)}</button>
          </div>
        )
      })}
      <button type="button" className="secondary" onClick={() => onChange([...links, { url: '' }])}>Add a link</button>
    </fieldset>
  )
}
