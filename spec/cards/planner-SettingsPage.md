# planner SettingsPage.tsx

**File:** `src/planner/SettingsPage.tsx`
**Tests:** `tests/planner-SettingsPage.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/layouts.ts`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/LayoutsEditor.tsx`, `src/planner/AreasEditor.tsx`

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
  onGeminiKey: (key: string) => void
}

export function SettingsPage(props: SettingsPageProps): JSX.Element
```

## Rules
- **settings**: `SettingsView` gets where the data is saved, the planning extras, the move buttons setting and the Gemini key, each calling its action or the callback given in the props.
- **areas**: `AreasEditor` is the child of `SettingsView`, so it shows only with the planning extras on.
- **layouts**: `LayoutsEditor` is passed as `layouts`, with the saved layouts.
- **claude**: `ClaudeCopy` is passed as `claude`. It hides itself when the tasks are kept in this browser.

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
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
import { AreasEditor } from './AreasEditor.tsx'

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
  onGeminiKey: (key: string) => void
}

/** Planner's settings, with Claude's own copy, the task layouts and the areas. */
export function SettingsPage(props: SettingsPageProps): JSX.Element {
  const { data, store, actions } = props
  const { extras } = data.settings
  const moveButtons = data.settings.moveButtons === true
  return (
    <SettingsView storeLabel={store.label} canUseFolder={props.canUseFolder} onUseBrowser={props.onUseBrowser}
      onUseFolder={props.onUseFolder} onUseDrive={props.onUseDrive} extras={extras} onExtras={(on) => { actions.extras(on) }}
      moveButtons={moveButtons} onMoveButtons={(on) => { actions.moveButtons(on) }}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={<ClaudeCopy store={store} data={data} />}
      layouts={<LayoutsEditor layouts={layouts(data)} extras={extras} onAdd={actions.addLayout}
        onEdit={actions.editLayout} onDelete={(id) => { actions.deleteLayout(id) }} />}>
      <AreasEditor data={data} onAddArea={actions.addArea} onDeleteArea={(id) => { actions.deleteArea(id) }}
        onListArea={(listId, areaId) => { actions.listArea(listId, areaId) }} onArchiveArea={(id, on) => { actions.areaArchived(id, on) }}
        onRenameArea={actions.renameArea} onOrderAreas={(ids) => { actions.orderAreas(ids) }} moveButtons={moveButtons} />
    </SettingsView>
  )
}
```
