import type { JSX } from 'react'
import { Icon, type IconName } from '../shared/Icon.tsx'
import { ShareMenuItem } from '../shared/ShareContext.tsx'

export interface MenuNavProps {
  /** How many meals are picked this week. */
  picked: number
  /** How many meals the week has room for: seven for each meal of the day planned. */
  places?: number
  /** How many meals there are. */
  meals: number
  /** Which page is shown: 'week', 'pick', 'shopping', 'receipt', 'extras', 'dates', 'meals', 'freezer', 'takeaways', 'bulk', 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when any link is clicked, so the phone drawer can close. */
  onPick?: () => void
  /** Hides the menu on a computer; no Hide menu button when not given. */
  onHide?: () => void
}

export function MenuNav(props: MenuNavProps): JSX.Element {
  const item = (page: string, href: string, icon: IconName, name: string, count?: string) => (
    <li key={page}>
      <a href={href} aria-current={props.current === page ? 'page' : undefined} onClick={() => { if (props.onPick) props.onPick() }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
        {count !== undefined && <span className="count">{count}</span>}
      </a>
    </li>
  )
  return (
    <nav id="menu-nav" className="sidebar" aria-label="Menu planner">
      {props.onHide && (
        <button type="button" className="nav-hide secondary" aria-controls="menu-nav" aria-expanded="true" onClick={props.onHide}>Hide menu</button>
      )}
      <ul className="views">
        {item('week', '#/menu', 'sun', 'This week')}
        {item('pick', '#/menu/pick', 'target', 'Pick meals', props.picked + '/' + (props.places ?? 7))}
        {item('shopping', '#/menu/shopping', 'list', 'Shopping list')}
        {item('receipt', '#/menu/receipt', 'ticket', 'Scan a receipt')}
        {item('extras', '#/menu/extras', 'plus', 'Extra items')}
        {item('dates', '#/menu/dates', 'calendar', 'Best-before dates')}
        {item('meals', '#/menu/meals', 'star', 'Meals', String(props.meals))}
        {item('freezer', '#/menu/freezer', 'snow', 'Freezer snacks')}
        {item('takeaways', '#/menu/takeaways', 'pin', 'Takeaways nearby')}
      </ul>
      <ul className="more">
        <ShareMenuItem current={props.current === 'changes'} onPick={props.onPick} />
        {item('bulk', '#/menu/bulk', 'wand', 'Change meals in bulk')}
        {item('transfer', '#/menu/transfer', 'swap', 'Import and export')}
        {item('settings', '#/menu/settings', 'settings', 'Settings')}
        {item('guide', '#/menu/guide', 'book', 'Guide')}
        {item('how-it-works', '#/menu/how-it-works', 'info', 'How it works')}
        {item('all-apps', '#/', 'apps', 'All apps')}
      </ul>
    </nav>
  )
}
