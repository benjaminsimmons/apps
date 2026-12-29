/** App Builder's settings: where the tasks it shares with Planner are saved, Coding with AI, the other agents' copies,
 * the repository and the Gemini key. Everything about the tasks themselves is in Planner's own Settings. */
import type { JSX } from 'react'
import { GeminiKeyForm } from '../shared/GeminiKeyForm.tsx'
import { StoreChoices } from '../shared/StoreChoices.tsx'
import { routeHash } from '../shared/router.ts'
import type { PartsPageProps } from '../planner/appParts.ts'
import { COPY_AGENTS } from '../planner/agentCopies.ts'
import { liveAreas } from '../planner/areaOrder.ts'
import { ClaudeCopy } from '../planner/ClaudeCopy.tsx'
import { codingOn } from '../planner/codingSetting.ts'
import { CodingSwitch } from './CodingSwitch.tsx'
import { RepoForm } from './RepoForm.tsx'

export type BuilderSettingsProps = Omit<PartsPageProps, 'route' | 'go' | 'onOpen'>

export function BuilderSettings(props: BuilderSettingsProps): JSX.Element {
  const { data, store, actions } = props
  const coding = codingOn(data)
  return (
    <section aria-labelledby="view-title" className="settings-page">
      <h1 id="view-title">Settings</h1>
      <p>App Builder and Planner share one file, so a change here shows in both. Areas, custom fields, task layouts and Claude's own copy are in <a href={routeHash({ app: 'planner', view: 'settings' })}>Planner's Settings</a>.</p>
      <CodingSwitch on={coding} onChange={(on) => { actions.codingWithAi(on) }} areas={liveAreas(data)}
        devAreas={data.settings.devAreas} onDevAreas={(ids) => { actions.devAreas(ids) }} />
      {coding && COPY_AGENTS.filter((a) => a !== 'claude').map((a) => <ClaudeCopy key={a} agent={a} store={store} data={data} />)}
      <RepoForm repo={data.settings.repo} onRepo={actions.repo} />
      <section aria-labelledby="store-title">
        <h2 id="store-title">Where your tasks are saved</h2>
        <StoreChoices things="tasks" storeLabel={store.label} canUseFolder={props.canUseFolder}
          onUseBrowser={props.onUseBrowser} onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} />
      </section>
      <section aria-labelledby="ai-title">
        <h2 id="ai-title">AI helper (optional)</h2>
        <p>A Gemini key lets App Builder check that a task is ready before you start work, and review its branch. It is the same key as in Planner. To get a free one, go to aistudio.google.com, sign in with a Google account, choose Get API key, then copy the key and paste it below. It is sent only to Google.</p>
        <GeminiKeyForm hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} keyInputId="gemini-key" removeClassName="danger" />
      </section>
    </section>
  )
}
