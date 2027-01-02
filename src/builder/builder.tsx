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
import { SprintsPage } from './SprintsPage.tsx'
import { WorkOrderPanel } from './WorkOrderPanel.tsx'

export const BUILDER: AppParts = {
  app: 'builder',
  name: 'App Builder',
  home: 'waiting',
  pages: {
    waiting: ({ data, actions, onOpen }) => <BuilderWaitingPage data={data} onOpen={onOpen} onApproveMainRelease={actions.approveMainRelease}
      onApprove={actions.approve} onAskForChanges={actions.askForChanges} onTryAgain={actions.tryAgain} onTakeOut={actions.takeOut} onStart={actions.startWork} />,
    review: ({ data, store, actions, route, go }) => <FinishedReview store={store} key={(route.id ?? '') + ':' + (route.params.doc ?? '')} data={data}
      taskId={route.id ?? ''} type={route.params.doc} onDecide={actions.decide} onDone={() => { go(routeHash({ app: 'builder', view: 'waiting' })) }} />,
    agents: ({ data, actions }) => <AgentsPage data={data} actions={actions} />,
    sprints: ({ data, today, actions, route, go, onOpen }) => <SprintsPage data={data} today={today} actions={actions} planId={route.id ?? ''} tab={route.params.tab} go={go} onOpen={onOpen} />,
    settings: (props) => <BuilderSettings {...props} />,
    guide: () => <BuilderGuideView />,
    'how-it-works': () => <BuilderHowItWorksView />,
  },
  shares: ['list', 'search', 'advanced-search'],
  Menu: BuilderMenu,
  TaskTools: BuilderTaskTools,
  TaskWork: ({ task, data }) => (codingOn(data) ? <WorkOrderPanel task={task} claudeLow={claudeLow(data)} /> : null),
}
