import type { JSX } from 'react'
import type { DragRowProps } from './useDragOrder.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'

export interface MenuLinkProps {
  href: string
  icon: IconName
  name: string
  current: boolean
  /** Shown beside the name when over 0. */
  count?: number
  /** Said after the count, for a screen reader. */
  countNote?: string
  onPick?: () => void
  drag?: DragRowProps
  dropTarget?: boolean
  colour?: string | null
}

/** One link in the menu on the left. */
export function MenuLink({ href, icon, name, current, count = 0, countNote, onPick, drag, dropTarget, colour }: MenuLinkProps): JSX.Element {
  return (
    <li className={dropTarget === true ? 'drop-target' : undefined} {...drag}>
      <a href={href} aria-current={current ? 'page' : undefined} data-colour={colour ?? undefined} onClick={() => { onPick?.() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {count > 0 && <span className="count">{count}</span>}
        {count > 0 && countNote !== undefined && <span className="sr-only">{countNote}</span>}
      </a>
    </li>
  )
}
