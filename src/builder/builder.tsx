/** App Builder: the screens for building software with AI agents, over the same tasks file, lists and search as Planner
 * ("Planner: move the app building screens into their own app that uses the same tasks file"). */
import type { AppParts } from '../planner/appParts.ts'
import { claudeLow } from '../planner/agentSettings.ts'
import { codingOn } from '../planner/codingSetting.ts'
import { routeHash } from '../shared/router.ts'
import { AgentsPage } from './AgentsPage.tsx'
import { BuilderGuideView } from './BuilderGuideView.tsx'
import { BuilderHowItWorksView } from './BuilderHowItWorksView.tsx'
import { BuilderMenu } from './BuilderMenu.tsx'
import { BuilderSettings } from './BuilderSettings.tsx'
import { BuilderTaskTools } from './BuilderTaskTools.tsx'
import { BuilderWaitingPage } from './BuilderWaitingPage.tsx'
import { FinishedReview } from './FinishedReview.tsx'
import { SprintPickPage } from './SprintPickPage.tsx'
import { SprintReviewView } from './SprintReviewView.tsx'
import { PlanStartWork } from './StartWorkButtons.tsx'
import { WorkOrderPanel } from './WorkOrderPanel.tsx'

export const BUILDER: AppParts = {
  app: 'builder',
  name: 'App Builder',
  home: 'waiting',
  pages: {
    waiting: ({ data, actions, onOpen }) => <BuilderWaitingPage data={data} onOpen={onOpen} onApproveMainRelease={actions.approveMainRelease}
      onApprove={actions.approve} onAskForChanges={actions.askForChanges} />,
    review: ({ data, store, actions, route, go }) => <FinishedReview store={store} key={(route.id ?? '') + ':' + (route.params.doc ?? '')} data={data}
      taskId={route.id ?? ''} type={route.params.doc} onDecide={actions.decide} onDone={() => { go(routeHash({ app: 'builder', view: 'waiting' })) }} />,
    agents: ({ data, actions }) => <AgentsPage data={data} actions={actions} />,
    'sprint-pick': ({ data, actions, route, go, onOpen }) => <SprintPickPage data={data} planId={route.id ?? ''} onPick={(p, t, to) => { actions.pickTask(p, t, to) }}
      onSearch={(p, s) => { actions.pickSearch(p, s) }} onOpen={onOpen} go={go} />,
    'sprint-review': ({ data, actions, route }) => <SprintReviewView data={data} planId={route.id ?? ''} onReleaseNote={(taskId, note) => actions.save(taskId, { releaseNote: note })} />,
    settings: (props) => <BuilderSettings {...props} />,
    guide: () => <BuilderGuideView />,
    'how-it-works': () => <BuilderHowItWorksView />,
  },
  shares: ['list', 'focus', 'search', 'advanced-search'],
  Menu: BuilderMenu,
  TaskTools: BuilderTaskTools,
  TaskWork: ({ task, data }) => (codingOn(data) ? <WorkOrderPanel task={task} claudeLow={claudeLow(data)} /> : null),
  PlanTools: ({ plan, data, actions }) => (codingOn(data) ? <PlanStartWork data={data} planId={plan.id} planName={plan.name} onStart={actions.startWork} /> : null),
}
