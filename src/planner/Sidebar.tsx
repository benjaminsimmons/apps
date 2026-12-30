import { ShareMenuItem } from '../shared/ShareContext.tsx'
import { type JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import { myDayTasks, importantTasks, plannedTasks, openCount } from './views.ts'
import { RunningPlan } from './RunningPlan.tsx'
import { ListMenu } from './ListMenu.tsx'
import { MenuLink } from './MenuLink.tsx'
import type { DateString, PlannerData } from './types.ts'
import type { IconName } from '../shared/Icon.tsx'
import { plainWaiting } from './workWaiting.ts'
import { liveProposals } from './proposals.ts'
import { plannerOnly } from './plannerOnly.ts'

export interface SidebarProps {
  data: PlannerData
  today: DateString
  /** Which page is shown: 'my-day', 'important', 'planned', 'list:' + a list id, 'focus', 'transfer', 'summary', 'settings', 'guide', 'how-it-works' or 'for-ai'. */
  current: string
  onAddList: (name: string) => boolean
  /** Called when any link in the menu is clicked, so the phone drawer can close. */
  onPick?: () => void
  /** Saves a new order for the lists after one is dragged. */
  onOrderLists?: (ids: string[]) => void
  /** Moves a task dragged from a list page onto a list in the menu. */
  onDropTask?: (taskId: string, listId: string) => void
  /** Puts a task dragged from a list page into the Focus plan shown at the top of the menu. */
  onDropPlan?: (taskId: string, planId: string) => void
  /** Takes a task off its Focus plan; App Builder's sprint planning uses it. */
  onLeavePlan?: (taskId: string) => void
  /** Hides the menu on a computer; no Hide menu button when not given. */
  onHide?: () => void
}

export function Sidebar(props: SidebarProps): JSX.Element {
  const { data, today, current, onPick } = props
  // The development areas' lists, tasks and sprints are in App Builder's menu instead.
  const shown = plannerOnly(data)
  // Proposed changes waiting for Accept or Dismiss, counted beside Settings.
  const proposed = liveProposals(data).length
  const waiting = plainWaiting(data)
  const page = (view: string, icon: IconName, name: string, count = 0, id: string | null = null, countNote?: string) => (
    <MenuLink href={routeHash({ app: 'planner', view, id })} icon={icon} name={name} current={current === view} count={count} countNote={countNote} onPick={onPick} />
  )
  return (
    <nav id="planner-menu" className="sidebar" aria-label="Planner">
      {props.onHide && (
        <button type="button" className="panel-hide secondary" aria-controls="planner-menu" aria-expanded="true" onClick={props.onHide}>Hide menu</button>
      )}
      <RunningPlan data={shown} today={today} onPick={onPick} onDropTask={props.onDropPlan} />
      <ul className="views">
        {page('my-day', 'sun', 'My Day', openCount(myDayTasks(shown, today)))}
        {page('important', 'star', 'Important', importantTasks(shown).length)}
        {page('planned', 'calendar', 'Planned', plannedTasks(shown).length)}
        {page('waiting', 'inbox', 'Waiting for you', waiting.plan.length + waiting.build.length)}
      </ul>
      <ListMenu data={shown} current={current} onAddList={props.onAddList} onPick={onPick} onOrderLists={props.onOrderLists} onDropTask={props.onDropTask} />
      <ul className="more">
        {data.settings.extras && page('focus', 'target', 'Focus plans')}
        <ShareMenuItem current={current === 'changes'} onPick={onPick} />
        {page('transfer', 'swap', 'Import and export')}
        {page('summary', 'chart', 'Summary')}
        {page('bulk', 'wand', 'Change in bulk')}
        {page('settings', 'settings', 'Settings', proposed, proposed > 0 ? 'proposals' : null, proposed === 1 ? ' proposed change' : ' proposed changes')}
        {page('guide', 'book', 'Guide')}
        {page('how-it-works', 'info', 'How it works')}
        {page('for-ai', 'sparkle', 'For AI assistants')}
        <MenuLink href="#/" icon="apps" name="All apps" current={false} />
      </ul>
    </nav>
  )
}
