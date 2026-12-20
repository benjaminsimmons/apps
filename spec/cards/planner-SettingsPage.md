# planner SettingsPage.tsx

**File:** `src/planner/SettingsPage.tsx`
**Tests:** `tests/planner-SettingsPage.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/layouts.ts`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/LayoutsEditor.tsx`, `src/planner/AreasEditor.tsx`, `src/planner/customFields.ts`, `src/planner/CustomFieldsEditor.tsx`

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
- **custom-fields**: `CustomFieldsEditor` shows before the task layouts, which are given the same fields.

## Out of scope
The wording and the boxes of each part, which are in those files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { layouts } from './layouts.ts'
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
=======
import { layouts } from './layouts.ts'
import { liveFields } from './customFields.ts'
import { SettingsView } from './SettingsView.tsx'
import { ClaudeCopy } from './ClaudeCopy.tsx'
import { CustomFieldsEditor } from './CustomFieldsEditor.tsx'
import { LayoutsEditor } from './LayoutsEditor.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Planner's settings, with Claude's own copy, the task layouts and the areas. */
=======
/** Planner's settings, with Claude's own copy, the custom fields, the task layouts and the areas. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  const moveButtons = data.settings.moveButtons === true
  return (
=======
  const moveButtons = data.settings.moveButtons === true
  const fields = liveFields(data)
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      layouts={<LayoutsEditor layouts={layouts(data)} extras={extras} onAdd={actions.addLayout}
        onEdit={actions.editLayout} onDelete={(id) => { actions.deleteLayout(id) }} />}>
=======
      layouts={<>
        <CustomFieldsEditor fields={fields} onAdd={actions.addField} onEdit={actions.editField} onDelete={actions.deleteField} onOrder={actions.orderFields} />
        <LayoutsEditor layouts={layouts(data)} fields={fields} extras={extras} onAdd={actions.addLayout}
          onEdit={actions.editLayout} onDelete={(id) => { actions.deleteLayout(id) }} />
      </>}>
>>>>>>> REPLACE
```
