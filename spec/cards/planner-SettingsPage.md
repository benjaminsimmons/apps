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
<<<<<<< SEARCH
import { AreasEditor } from './AreasEditor.tsx'

=======
import { AreasEditor } from './AreasEditor.tsx'
import { ProposalsPanel } from './ProposalsPanel.tsx'

>>>>>>> REPLACE
<<<<<<< SEARCH
  const fields = liveFields(data)
  return (
=======
  const fields = liveFields(data)
  // Claude's proposals come through Claude's copy, so they show with it; in this browser only once one has been made.
  const proposals = store.kind === 'browser' && data.proposals === undefined ? undefined
    : <ProposalsPanel data={data} onAccept={(id) => { actions.acceptProposal(id) }} onDismiss={(id) => { actions.dismissProposal(id) }} />
  return (
>>>>>>> REPLACE
<<<<<<< SEARCH
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <ClaudeCopy store={store} data={data} />}
=======
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <ClaudeCopy store={store} data={data} />} proposals={proposals}
>>>>>>> REPLACE
```
