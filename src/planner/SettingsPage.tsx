import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import { layouts } from './layouts.ts'
import { liveFields } from './customFields.ts'
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { COPY_AGENTS } from './agentCopies.ts'
import { codingOn } from './codingSetting.ts'
import { liveAreas } from './areaOrder.ts'
import { CodingSwitch } from './CodingSwitch.tsx'
import { CustomFieldsEditor } from './CustomFieldsEditor.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
import { AreasEditor } from './AreasEditor.tsx'
import { ProposalsPanel } from './ProposalsPanel.tsx'
import { mergeLine, type CopyMerge } from './copyMerge.ts'
import { CloudCopyBox } from './CloudCopyBox.tsx'
import type { CloudCopySettings, CloudRead } from './cloudCopy.ts'

export interface SettingsPageProps {
  data: PlannerData
  store: TextStore
  actions: Actions
  canUseFolder: boolean
  onUseBrowser: () => void
  onUseFolder: () => void
  /** Null until Google Drive has been set up; Settings then hides its button. */
  onUseDrive: (() => void) | null
  geminiKey: string
  onGeminiKey: (key: string, keep?: boolean) => void
  /** The section to open at, from the page's address; `'proposals'` opens at the proposed changes. */
  section?: string | null
  /** When Claude's copy was last merged in (`copyMerge` from `usePlanner`); left out before any merge. */
  copyMerge?: CopyMerge
  /** Where the Claude cloud session's copy is read from (`cloudCopy.ts`); with `onCloud` left out the section is not shown. */
  cloud?: CloudCopySettings | null
  /** How the last read of it went; null before any. */
  cloudRead?: CloudRead | null
  onCloud?: (settings: CloudCopySettings | null) => void
}

/** Planner's settings, with Claude's own copy, the custom fields, the task layouts and the areas. */
export function SettingsPage(props: SettingsPageProps): JSX.Element {
  const { data, store, actions } = props
  const { extras } = data.settings
  const moveButtons = data.settings.moveButtons === true
  // Let Qwen edit and Let Gemini edit show only with Coding with AI on ("Planner: a setting that turns on coding with AI").
  const coding = codingOn(data)
  const fields = liveFields(data)
  // Claude's proposals come through Claude's copy, so they show with it; in this browser only once one has been made.
  const proposals = store.kind === 'browser' && data.proposals === undefined ? undefined
    : <ProposalsPanel data={data} onAccept={(id) => { actions.acceptProposal(id) }} onDismiss={(id) => { actions.dismissProposal(id) }} />
  // Settings already saved are always shown, so they can be removed.
  const cloudBox = props.onCloud === undefined ? undefined
    : <CloudCopyBox settings={props.cloud ?? null} read={props.cloudRead ?? null} paused={store.kind === 'browser'} onSave={props.onCloud} />
  return (
    <SettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
      onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} extras={extras} onExtras={(on) => { actions.extras(on) }}
      moveButtons={moveButtons} onMoveButtons={(on) => { actions.moveButtons(on) }}
      repo={data.settings.repo} onRepo={actions.repo}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? cloudBox : <>{COPY_AGENTS.filter((a) => coding || a === 'claude').map((a) => <ClaudeCopy key={a} agent={a} store={store} data={data}
        merged={a === 'claude' ? mergeLine(props.copyMerge, new Date()) : undefined} />)}
        {cloudBox}</>} proposals={proposals}
      coding={<CodingSwitch on={coding} onChange={(on) => { actions.codingWithAi(on) }} areas={liveAreas(data)}
        devAreas={data.settings.devAreas} onDevAreas={(ids) => { actions.devAreas(ids) }} />}
      jumpTo={props.section === 'proposals' && proposals !== undefined ? 'proposals-title' : undefined}
      layouts={<>
        <CustomFieldsEditor fields={fields} onAdd={actions.addField} onEdit={actions.editField} onDelete={actions.deleteField} onOrder={actions.orderFields} />
        <LayoutsEditor layouts={layouts(data)} fields={fields} extras={extras} onAdd={actions.addLayout}
          onEdit={actions.editLayout} onDelete={(id) => { actions.deleteLayout(id) }} />
      </>}>
      <AreasEditor data={data} onAddArea={actions.addArea} onDeleteArea={(id) => { actions.deleteArea(id) }}
        onListArea={(listId, areaId) => { actions.listArea(listId, areaId) }} onArchiveArea={(id, on) => { actions.areaArchived(id, on) }}
        onRenameArea={actions.renameArea} onOrderAreas={(ids) => { actions.orderAreas(ids) }} moveButtons={moveButtons} />
    </SettingsView>
  )
}
