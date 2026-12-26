import type { JSX } from 'react'
import type { Scenario } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'
import { routeHash } from '../shared/router.ts'

export interface BudgetMenuProps {
  scenarios: Scenario[]
  /** The page shown: 'new', 'scenarios', 'scenario:' and an id, 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when a link is pressed, so the phone menu can close. */
  onPick: () => void
}

export function BudgetMenu({ scenarios, current, onPick }: BudgetMenuProps): JSX.Element {
  const item = (key: string, href: string, icon: IconName, name: string) => (
    <li key={key}>
      <a href={href} aria-current={current === key ? 'page' : undefined} onClick={(event) => { event.preventDefault(); onPick(); window.location.href = href }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
      </a>
    </li>
  )
  return (
    <nav id="budget-menu" className="sidebar" aria-label="Retirement planner">
      <ul className="views">
        {item('new', '#/budget', 'plus', 'New plan')}
        {item('scenarios', '#/budget/scenarios', 'chart', 'Scenarios')}
      </ul>
      {scenarios.length > 0 && <h2>Saved scenarios</h2>}
      <ul className="lists">{scenarios.map((s) => item('scenario:' + s.id, routeHash({ app: 'budget', view: 'scenario', id: s.id }), 'target', s.name))}</ul>
      <ul className="more">
        {item('transfer', '#/budget/transfer', 'swap', 'Import and export')}
        {item('settings', '#/budget/settings', 'settings', 'Settings')}
        {item('guide', '#/budget/guide', 'book', 'Guide')}
        {item('how-it-works', '#/budget/how-it-works', 'info', 'How it works')}
        {item('apps', '#/', 'apps', 'All apps')}
      </ul>
    </nav>
  )
}
