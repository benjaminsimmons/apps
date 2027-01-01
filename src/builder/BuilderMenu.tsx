/** App Builder's menu: what waits, the agents and the sprint, then the lists of the development areas. */
import type { JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { IconName } from '../shared/Icon.tsx'
import type { SidebarProps } from '../planner/Sidebar.tsx'
import { ListMenu } from '../planner/ListMenu.tsx'
import { MenuLink } from '../planner/MenuLink.tsx'
import { RunningPlan } from '../planner/RunningPlan.tsx'
import { useSprintMode } from '../planner/useSprintMode.ts'
import { codingOn } from '../planner/codingSetting.ts'
import { mainRelease, releaseWaits } from '../planner/mainRelease.ts'
import { plainWaiting, workWaiting } from '../planner/workWaiting.ts'
import { lastPlanId } from '../planner/sprintPick.ts'
import { SprintPlans } from './SprintPlans.tsx'

export function BuilderMenu(props: SidebarProps): JSX.Element {
  const { data, today, current, onPick } = props
  const [sprintOn, setSprint] = useSprintMode()
  const { extras, devAreas } = data.settings
  const sprint = extras && sprintOn
  const plain = plainWaiting(data)
  const work = codingOn(data) ? workWaiting(data).length + (releaseWaits(mainRelease(data)) ? 1 : 0) : 0
  const page = (view: string, icon: IconName, name: string, count = 0, id: string | null = null) => (
    <MenuLink href={routeHash({ app: 'builder', view, id })} icon={icon} name={name} current={current === view} count={count} onPick={onPick} />
  )
  return (
    <nav id="planner-menu" className="sidebar" aria-label="App Builder">
      {props.onHide && (
        <button type="button" className="panel-hide secondary" aria-controls="planner-menu" aria-expanded="true" onClick={props.onHide}>Hide menu</button>
      )}
      {extras && (
        <button type="button" className="sprint-toggle" aria-pressed={sprint} onClick={() => { setSprint(!sprint) }}>Sprint planning</button>
      )}
      {sprint ? (
        <SprintPlans data={data} onPick={onPick}
          onDropPlan={(taskId, planId) => { props.onDropPlan?.(taskId, planId) }} onLeavePlan={(taskId) => { props.onLeavePlan?.(taskId) }} />
      ) : <>
        <RunningPlan data={data} today={today} onPick={onPick} onDropTask={props.onDropPlan} />
        <ul className="views">
          {page('waiting', 'inbox', 'Waiting for you', work + plain.plan.length + plain.build.length)}
          {page('agents', 'sparkle', 'Agents')}
          {extras && page('sprint-pick', 'target', 'Plan a sprint', 0, lastPlanId(data, localStorage))}
        </ul>
        <ListMenu data={data} current={current} areaIds={devAreas} onAddList={props.onAddList} onPick={onPick}
          onOrderLists={props.onOrderLists} onDropTask={props.onDropTask} />
      </>}
      <ul className="more">
        {extras && page('focus', 'target', 'Focus plans')}
        {page('settings', 'settings', 'Settings')}
        {page('guide', 'book', 'Guide')}
        {page('how-it-works', 'info', 'How it works')}
        <MenuLink href="#/planner/my-day" icon="sun" name="Planner" current={false} />
        <MenuLink href="#/" icon="apps" name="All apps" current={false} />
      </ul>
    </nav>
  )
}
