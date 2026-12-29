import type { JSX } from 'react'
import { Icon, type IconName } from '../shared/Icon.tsx'
import { ShareMenuItem } from '../shared/ShareContext.tsx'

export interface ExerciseNavProps {
  /** How many plans there are. */
  plans: number
  /** How many exercises there are. */
  exercises: number
  /** Which page is shown: 'today', 'plans', 'library', 'progress', 'templates', 'types', 'transfer', 'settings', 'guide' or 'how-it-works'. */
  current: string
  /** Called when any link is clicked, so the phone drawer can close. */
  onPick?: () => void
}

export function ExerciseNav(props: ExerciseNavProps): JSX.Element {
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
    <nav id="exercise-nav" className="sidebar" aria-label="Exercise planner">
      <ul className="views">
        {item('today', '#/exercise', 'sun', 'Today')}
        {item('plans', '#/exercise/plans', 'calendar', 'Plans', String(props.plans))}
        {item('library', '#/exercise/library', 'list', 'Exercises', String(props.exercises))}
        {item('progress', '#/exercise/progress', 'chart', 'Progress')}
      </ul>
      <ul className="more">
        <ShareMenuItem current={props.current === 'changes'} onPick={props.onPick} />
        {item('templates', '#/exercise/templates', 'target', 'Templates')}
        {item('types', '#/exercise/types', 'star', 'Exercise types')}
        {item('transfer', '#/exercise/transfer', 'swap', 'Import and export')}
        {item('settings', '#/exercise/settings', 'settings', 'Settings')}
        {item('guide', '#/exercise/guide', 'book', 'Guide')}
        {item('how-it-works', '#/exercise/how-it-works', 'info', 'How it works')}
        {item('all-apps', '#/', 'apps', 'All apps')}
      </ul>
    </nav>
  )
}
