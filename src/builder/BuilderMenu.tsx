/** App Builder's menu: the current sprint, what waits, the sprints and the agents, then the lists of the development areas. */
import type { JSX } from 'react'
import { routeHash } from '../shared/router.ts'
import type { IconName } from '../shared/Icon.tsx'
import type { SidebarProps } from '../planner/Sidebar.tsx'
import { ListMenu } from '../planner/ListMenu.tsx'
import { MenuLink } from '../planner/MenuLink.tsx'
import { PlanBox } from '../planner/PlanBox.tsx'
import { codingOn } from '../planner/codingSetting.ts'
import { mainRelease, releaseWaits } from '../planner/mainRelease.ts'
import { stoppedWork } from '../planner/stoppedWork.ts'
import { plainWaiting } from '../planner/plainWaiting.ts'
import { workWaiting } from '../planner/workWaiting.ts'
import { currentSprint, sprintHash, useLastSprintId } from './sprints.ts'

export function BuilderMenu(props: SidebarProps): JSX.Element {
  const { data, today, current, onPick } = props
  const { extras, devAreas } = data.settings
  const lastId = useLastSprintId()
  const sprint = extras ? currentSprint(data, lastId) : null
  const plain = plainWaiting(data)
  const work = codingOn(data) ? workWaiting(data).length + stoppedWork(data).length + (releaseWaits(mainRelease(data)) ? 1 : 0) : 0
  const page = (view: string, icon: IconName, name: string, count = 0) => (
    <MenuLink href={routeHash({ app: 'builder', view })} icon={icon} name={name} current={current === view} count={count} onPick={onPick} />
  )
  return (
    <nav id="planner-menu" className="sidebar" aria-label="App Builder">
      {props.onHide && (
        <button type="button" className="panel-hide secondary" aria-controls="planner-menu" aria-expanded="true" onClick={props.onHide}>Hide menu</button>
      )}
      {sprint !== null && <PlanBox kind="Current sprint" plan={sprint} data={data} today={today} href={sprintHash(sprint.id)} onPick={onPick} onDropTask={props.onDropPlan} />}
      <ul className="views">
        {page('waiting', 'inbox', 'Waiting for you', work + plain.plan.length + plain.build.length)}
        {extras && page('sprints', 'target', 'Sprints')}
        {page('agents', 'sparkle', 'Agents')}
      </ul>
      <ListMenu data={data} current={current} areaIds={devAreas} onAddList={props.onAddList} onPick={onPick}
        onOrderLists={props.onOrderLists} onDropTask={props.onDropTask} />
      <ul className="more">
        {page('settings', 'settings', 'Settings')}
        {page('guide', 'book', 'Guide')}
        {page('how-it-works', 'info', 'How it works')}
        <MenuLink href="#/planner/my-day" icon="sun" name="Planner" current={false} />
        <MenuLink href="#/" icon="apps" name="All apps" current={false} />
      </ul>
    </nav>
  )
}
