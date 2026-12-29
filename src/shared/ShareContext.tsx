/** Sharing, for the parts of an app's pages that show it: the menu's link and the marks beside things. */
import { createContext, useContext, type JSX, type ReactNode } from 'react'
import { Icon } from './Icon.tsx'
import type { MarkState } from './shareReview.ts'
import type { ShareState } from './useSharing.ts'

interface Shown { app: string; share: ShareState | null }
const ShareContext = createContext<Shown>({ app: '', share: null })

/** `app` is the app's address after `#/`. */
export function ShareProvider({ app, share, children }: Shown & { children: ReactNode }): JSX.Element {
  return <ShareContext.Provider value={{ app, share }}>{children}</ShareContext.Provider>
}

const WORDS: Record<MarkState, (email: string) => string> = {
  waiting: (email) => 'Waiting for ' + email, refused: () => 'Refused', accepted: () => 'Accepted',
}

/** Where this person's change to the record with this id stands; nothing when nobody decides on it. */
export function ShareMark({ id }: { id: string }): JSX.Element | null {
  const { share } = useContext(ShareContext)
  const marks = share?.marks.filter((m) => m.id === id) ?? []
  const mark = marks.find((m) => m.state === 'waiting') ?? marks.at(-1)
  return mark === undefined ? null : <span className={'share-mark ' + mark.state}>{WORDS[mark.state](mark.email)}</span>
}

/** Under the name of a shared trip, list or plan: who decides on changes to it, when someone else does. */
export function ShareNote({ of }: { of: string }): JSX.Element | null {
  const { share } = useContext(ShareContext)
  const by = share?.decidedBy.filter((d) => d.keys.includes(of)).map((d) => d.email) ?? []
  return by.length === 0 ? null : <p className="share-note">{by.join(' and ') + (by.length === 1 ? ' decides' : ' decide') + ' on changes to this. Yours wait until they are accepted.'}</p>
}

/** The menu's link to the changes, once something is shared, with how many wait for this person. */
export function ShareMenuItem({ current, onPick }: { current: boolean; onPick?: () => void }): JSX.Element | null {
  const { app, share } = useContext(ShareContext)
  if (share === null || share.list === null || share.list.sharedWith.length + share.list.partners.length === 0) return null
  const waiting = share.review.length
  return (
    <li>
      <a href={'#/' + app + '/changes'} aria-current={current ? 'page' : undefined} onClick={onPick}>
        <Icon name="swap" />
        <span className="name">{waiting > 0 ? 'Changes to review' : 'Shared changes'}</span>
        {waiting > 0 && <span className="count">{waiting}</span>}
      </a>
    </li>
  )
}
