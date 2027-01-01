/** App Builder's Waiting for you: the work to approve, the release to main, and the tasks whose Waiting for you field is set
 * ("Planner: Waiting for you moves to App Builder"). */
import type { JSX } from 'react'
import type { PlannerData } from '../planner/types.ts'
import { codingOn } from '../planner/codingSetting.ts'
import { mainRelease, releaseWaits } from '../planner/mainRelease.ts'
import { plainWaiting, workWaiting } from '../planner/workWaiting.ts'
import { WaitingNoticeSetting } from '../planner/WaitingNoticeSetting.tsx'
import { CodingOff } from './CodingOff.tsx'
import { PlainWaiting } from './PlainWaiting.tsx'
import { MainReleaseSection } from './MainReleaseSection.tsx'
import { WorkToApprove } from './WorkToApprove.tsx'

export interface BuilderWaitingPageProps {
  data: PlannerData
  onOpen: (taskId: string) => void
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  onApproveMainRelease: () => boolean
  onApprove: (taskId: string) => boolean
  onAskForChanges: (taskId: string, what: string) => boolean
}

export function BuilderWaitingPage({ data, onOpen, onApproveMainRelease, onApprove, onAskForChanges }: BuilderWaitingPageProps): JSX.Element {
  const plain = <PlainWaiting data={data} onOpen={onOpen} onApprove={onApprove} onAskForChanges={onAskForChanges} />
  if (!codingOn(data)) return <><CodingOff title="Waiting for you" to="start work on your tasks and approve what the agents build" /><WaitingNoticeSetting />{plain}</>
  const work = workWaiting(data)
  const { plan, build } = plainWaiting(data)
  const count = work.length + plan.length + build.length
  const release = mainRelease(data)
  const parts = [...(count > 0 ? [count === 1 ? '1 task' : count + ' tasks'] : []), ...(releaseWaits(release) ? ['a release to main'] : [])]
  const summary = parts.length === 0 ? 'No work is waiting for you.'
    : (parts.join(' and ') + (parts.length === 1 && count < 2 ? ' is' : ' are') + ' waiting for you.').replace(/^a/, 'A')
  return (
    <section className="waiting-page" aria-labelledby="view-title">
      <h1 id="view-title">Waiting for you</h1>
      <p className="subtitle">{summary}</p>
      <WaitingNoticeSetting />
      <WorkToApprove items={work} onOpen={onOpen} />
      {plain}
      <MainReleaseSection release={release} onApprove={onApproveMainRelease} />
    </section>
  )
}
