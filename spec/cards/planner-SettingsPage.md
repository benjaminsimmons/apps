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
- **claude**: `ClaudeCopy` is passed as `claude`, except when `store.kind` is `'browser'`, where Claude cannot reach the file; then `claude` is left out, so the section menu does not list it.
- **custom-fields**: `CustomFieldsEditor` shows before the task layouts, which are given the same fields.
- **repo** ("Planner: link a task's spec cards and branch"): `SettingsView` gets `repo={data.settings.repo}` and `onRepo={actions.repo}`.

## Out of scope
The wording and the boxes of each part, which are in those files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      moveButtons={moveButtons} onMoveButtons={(on) => { actions.moveButtons(on) }}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <ClaudeCopy store={store} data={data} />}
=======
      moveButtons={moveButtons} onMoveButtons={(on) => { actions.moveButtons(on) }}
      repo={data.settings.repo} onRepo={actions.repo}
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <ClaudeCopy store={store} data={data} />}
>>>>>>> REPLACE
```
