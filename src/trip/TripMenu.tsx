import type { JSX } from 'react'
import type { DateString, TripData } from './types.ts'
import type { IconName } from '../shared/Icon.tsx'
import { routeHash } from '../shared/router.ts'
import { liveTrips } from './views.ts'
import { daysBetween } from './views.ts'
import { Icon } from '../shared/Icon.tsx'
import { ShareMenuItem } from '../shared/ShareContext.tsx'

export interface TripMenuProps {
  data: TripData
  today: DateString
  /** Which page is shown: 'trip:' + a trip id, 'new', 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when any link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function shortCountdown(start: DateString, end: DateString, today: DateString): string {
  const days = daysBetween(today, start)
  if (days > 0) {
    return `${days}d`
  }
  if (days >= -daysBetween(start, end)) {
    return 'Now'
  }
  return 'Done'
}

function item(
  key: string,
  href: string,
  icon: IconName,
  name: string,
  isCurrent: boolean,
  count?: string,
  onPick?: () => void
): JSX.Element {
  return (
    <li key={key}>
      <a href={href} aria-current={isCurrent ? 'page' : undefined} onClick={(e) => {
        e.preventDefault()
        if (onPick) onPick()
        window.location.href = href
      }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {count !== undefined && <span className="count">{count}</span>}
      </a>
    </li>
  )
}

export function TripMenu(props: TripMenuProps): JSX.Element {
  const { data, today, current } = props
  const trips = liveTrips(data)
  
  return (
    <nav id="trip-menu" className="sidebar" aria-label="Trip planner">
      <h2>Trips</h2>
      <ul className="lists">
        {trips.map((t) => item(
          t.id,
          routeHash({ app: 'trip', view: 'trip', id: t.id }),
          'calendar',
          t.name,
          current === 'trip:' + t.id,
          shortCountdown(t.start, t.end, today),
          props.onPick
        ))}
      </ul>
      <ul className="views">
        {item('new', routeHash({ app: 'trip', view: 'new' }), 'plus', 'New trip', current === 'new', undefined, props.onPick)}
      </ul>
      <ul className="more">
        <ShareMenuItem current={current === 'changes'} onPick={props.onPick} />
        {item('transfer', routeHash({ app: 'trip', view: 'transfer' }), 'swap', 'Import and export', current === 'transfer', undefined, props.onPick)}
        {item('settings', routeHash({ app: 'trip', view: 'settings' }), 'settings', 'Settings', current === 'settings', undefined, props.onPick)}
        {item('guide', routeHash({ app: 'trip', view: 'guide' }), 'book', 'Guide', current === 'guide', undefined, props.onPick)}
        {item('how-it-works', routeHash({ app: 'trip', view: 'how-it-works' }), 'info', 'How it works', current === 'how-it-works', undefined, props.onPick)}
        {item('apps', '#/', 'apps', 'All apps', current === 'apps', undefined, props.onPick)}
      </ul>
    </nav>
  )
}
