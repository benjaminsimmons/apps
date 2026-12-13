# exercise ExerciseNav.tsx

**File:** `src/exercise/ExerciseNav.tsx`
**Tests:** `tests/exercise-ExerciseNav.test.tsx`
**Depends on:** `src/shared/Icon.tsx`

## Purpose
The Exercise planner's side menu: today, the plans, the exercises and progress, then the other pages. On a phone
it slides in as a drawer, the same as the other apps'.

## Interface
```ts
import type { JSX } from 'react'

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

export function ExerciseNav(props: ExerciseNavProps): JSX.Element
```

## Rules
- **nav**: everything is inside `<nav id="exercise-nav" className="sidebar" aria-label="Exercise planner">`.
- **views**: first `<ul className="views">` with links, in this order: `Today` (`href` `'#/exercise'`, icon `sun`, page `today`), `Plans` (`'#/exercise/plans'`, icon `calendar`, page `plans`, count `String(plans)`), `Exercises` (`'#/exercise/library'`, icon `list`, page `library`, count `String(exercises)`) and `Progress` (`'#/exercise/progress'`, icon `chart`, page `progress`).
- **more-links**: then `<ul className="more">` with links, in this order: `Templates` (`'#/exercise/templates'`, icon `target`, page `templates`), `Exercise types` (`'#/exercise/types'`, icon `star`, page `types`), `Import and export` (`'#/exercise/transfer'`, icon `swap`, page `transfer`), `Settings` (`'#/exercise/settings'`, icon `settings`), `Guide` (`'#/exercise/guide'`, icon `book`), `How it works` (`'#/exercise/how-it-works'`, icon `info`), and `All apps` (`'#/'`, icon `apps`, never current).
- **link-shape**: every link holds an `<Icon>`, then `<span className="name">` with its name, then `<span className="count">` for the two links with a count only. Every link sits in its own `<li>`; each `<ul>` holds only `<li>` elements.
- **current**: the link for the page named by `current` has `aria-current="page"`; no other link does.
- **pick**: clicking any link calls `onPick()` when it is given, and still follows the link.

## Shape
```tsx
import type { JSX } from 'react'
import { Icon, type IconName } from '../shared/Icon.tsx'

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
```

## Out of scope
Opening and closing the drawer (the page does that).
