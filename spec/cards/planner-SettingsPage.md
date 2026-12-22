# planner SettingsPage.tsx

**File:** `src/planner/SettingsPage.tsx`
**Tests:** `tests/planner-SettingsPage.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/layouts.ts`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/LayoutsEditor.tsx`, `src/planner/AreasEditor.tsx`, `src/planner/customFields.ts`, `src/planner/CustomFieldsEditor.tsx`, `src/planner/ProposalsPanel.tsx`

## Purpose
Planner's Settings page: it joins `SettingsView` to the data and the actions, with Claude's own copy, the task layouts and the areas inside it.

## Interface
```ts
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
  onGeminiKey: (key: string, keep?: boolean) => void  // keep false: this visit only
}

export function SettingsPage(props: SettingsPageProps): JSX.Element
```

## Rules
- **settings**: `SettingsView` gets where the data is saved, the planning extras, the move buttons setting and the Gemini key, each calling its action or the callback given in the props.
- **areas**: `AreasEditor` is the child of `SettingsView`, so it shows only with the planning extras on.
- **layouts**: `LayoutsEditor` is passed as `layouts`, with the saved layouts.
- **claude**: `ClaudeCopy` is passed as `claude`, except when `store.kind` is `'browser'`, where Claude cannot reach the file; then `claude` is left out, so the section menu does not list it.
- **custom-fields**: `CustomFieldsEditor` shows before the task layouts, which are given the same fields.
- **repo** ("Planner: link a task's spec cards and branch"): `SettingsView` gets `repo={data.settings.repo}` and `onRepo={actions.repo}`.
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `ProposalsPanel` with the data, `onAccept` calling `actions.acceptProposal` and `onDismiss` calling `actions.dismissProposal`, is passed as `proposals`, except in this browser (`store.kind` `'browser'`) while the data has no `proposals` at all.

## Out of scope
The wording and the boxes of each part, which are in those files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import { layouts } from './layouts.ts'
import { liveFields } from './customFields.ts'
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { CustomFieldsEditor } from './CustomFieldsEditor.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
import { AreasEditor } from './AreasEditor.tsx'
import { ProposalsPanel } from './ProposalsPanel.tsx'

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
}

/** Planner's settings, with Claude's own copy, the custom fields, the task layouts and the areas. */
export function SettingsPage(props: SettingsPageProps): JSX.Element {
  const { data, store, actions } = props
  const { extras } = data.settings
  const moveButtons = data.settings.moveButtons === true
  const fields = liveFields(data)
  // Claude's proposals come through Claude's copy, so they show with it; in this browser only once one has been made.
  const proposals = store.kind === 'browser' && data.proposals === undefined ? undefined
    : <ProposalsPanel data={data} onAccept={(id) => { actions.acceptProposal(id) }} onDismiss={(id) => { actions.dismissProposal(id) }} />
  return (
    <SettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
      onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} extras={extras} onExtras={(on) => { actions.extras(on) }}
      moveButtons={moveButtons} onMoveButtons={(on) => { actions.moveButtons(on) }}
      repo={data.settings.repo} onRepo={actions.repo}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <ClaudeCopy store={store} data={data} />} proposals={proposals}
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
```
