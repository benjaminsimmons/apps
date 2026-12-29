/** App Builder's Waiting for you: the work to approve and the release to main. Tasks with the Waiting for you field stay on Planner's. */
import type { JSX } from 'react'
import type { PlannerData } from '../planner/types.ts'
import { codingOn } from '../planner/codingSetting.ts'
import { mainRelease, releaseWaits } from '../planner/mainRelease.ts'
import { plainWaiting, workWaiting } from '../planner/workWaiting.ts'
import { WaitingNoticeSetting } from '../planner/WaitingNoticeSetting.tsx'
import { routeHash } from '../shared/router.ts'
import { CodingOff } from './CodingOff.tsx'
import { MainReleaseSection } from './MainReleaseSection.tsx'
import { WorkToApprove } from './WorkToApprove.tsx'

export interface BuilderWaitingPageProps {
  data: PlannerData
  onOpen: (taskId: string) => void
  /** Approves releasing integration to main ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  onApproveMainRelease: () => boolean
}

export function BuilderWaitingPage({ data, onOpen, onApproveMainRelease }: BuilderWaitingPageProps): JSX.Element {
  if (!codingOn(data)) return <CodingOff title="Waiting for you" to="start work on your tasks and approve what the agents build" />
  const work = workWaiting(data)
  const { plan, build } = plainWaiting(data)
  const others = plan.length + build.length
  const release = mainRelease(data)
  const parts = [...(work.length > 0 ? [work.length === 1 ? '1 task' : work.length + ' tasks'] : []), ...(releaseWaits(release) ? ['a release to main'] : [])]
  const summary = parts.length === 0 ? 'No work is waiting for you.'
    : (parts.join(' and ') + (parts.length === 1 && work.length < 2 ? ' is' : ' are') + ' waiting for you.').replace(/^a/, 'A')
  return (
    <section className="waiting-page" aria-labelledby="view-title">
      <h1 id="view-title">Waiting for you</h1>
      <p className="subtitle">{summary}</p>
      {others > 0 && <p><a href={routeHash({ app: 'planner', view: 'waiting' })}>{others === 1 ? '1 other task waits' : others + ' other tasks wait'} for you in Planner</a></p>}
      <WaitingNoticeSetting />
      <WorkToApprove items={work} onOpen={onOpen} />
      <MainReleaseSection release={release} onApprove={onApproveMainRelease} />
    </section>
  )
}
