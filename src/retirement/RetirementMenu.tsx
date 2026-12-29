import type { JSX } from 'react'
import type { Scenario } from './types.ts'
import { Icon, type IconName } from '../shared/Icon.tsx'
import { ShareMenuItem } from '../shared/ShareContext.tsx'
import { routeHash } from '../shared/router.ts'

export interface RetirementMenuProps {
  scenarios: Scenario[]
  /** The page shown: 'new', 'scenarios', 'scenario:' and an id, 'transfer', 'settings', 'guide', 'how-it-works' or 'checks'. */
  current: string
  /** Called when a link is pressed, so the phone menu can close. */
  onPick: () => void
}

export function RetirementMenu({ scenarios, current, onPick }: RetirementMenuProps): JSX.Element {
  const item = (key: string, href: string, icon: IconName, name: string) => (
    <li key={key}>
      <a href={href} aria-current={current === key ? 'page' : undefined} onClick={(event) => { event.preventDefault(); onPick(); window.location.href = href }}>
        <Icon name={icon} />
        <span className="name">{name}</span>
      </a>
    </li>
  )
  return (
    <nav id="retirement-menu" className="sidebar" aria-label="Retirement planner">
      <ul className="views">
        {item('new', '#/retirement', 'plus', 'New plan')}
        {item('scenarios', '#/retirement/scenarios', 'chart', 'Scenarios')}
      </ul>
      {scenarios.length > 0 && <h2>Saved scenarios</h2>}
      <ul className="lists">{scenarios.map((s) => item('scenario:' + s.id, routeHash({ app: 'retirement', view: 'scenario', id: s.id }), 'target', s.name))}</ul>
      <ul className="more">
        <ShareMenuItem current={current === 'changes'} onPick={onPick} />
        {item('transfer', '#/retirement/transfer', 'swap', 'Import and export')}
        {item('settings', '#/retirement/settings', 'settings', 'Settings')}
        {item('guide', '#/retirement/guide', 'book', 'Guide')}
        {item('how-it-works', '#/retirement/how-it-works', 'info', 'How it works')}
        {item('checks', '#/retirement/checks', 'search', 'Check the calculations')}
        {item('apps', '#/', 'apps', 'All apps')}
      </ul>
    </nav>
  )
}
