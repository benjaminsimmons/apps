# planner SettingsPage.tsx

**File:** `src/planner/SettingsPage.tsx`
**Tests:** `tests/planner-SettingsPage.test.tsx`, `tests/planner-SettingsPage-copyMerge.test.tsx`
**Depends on:** `src/planner/agentCopies.ts`, `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/layouts.ts`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/LayoutsEditor.tsx`, `src/planner/AreasEditor.tsx`, `src/planner/customFields.ts`, `src/planner/CustomFieldsEditor.tsx`, `src/planner/ProposalsPanel.tsx`, `src/planner/codingSetting.ts`, `src/planner/CodingSwitch.tsx`, `src/planner/areaOrder.ts`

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
- **claude** ("Planner: merge a copy file per agent, not only Claude's"): one `ClaudeCopy` for each agent in `COPY_AGENTS` (from `./agentCopies.ts`), in that order, each with its `agent`, is passed together as `claude`, except when `store.kind` is `'browser'`, where no agent can reach the file; then `claude` is left out, so the section menu does not list it.
- **custom-fields**: `CustomFieldsEditor` shows before the task layouts, which are given the same fields.
- **repo** ("Planner: link a task's spec cards and branch"): `SettingsView` gets `repo={data.settings.repo}` and `onRepo={actions.repo}`.
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `ProposalsPanel` with the data, `onAccept` calling `actions.acceptProposal` and `onDismiss` calling `actions.dismissProposal`, is passed as `proposals`, except in this browser (`store.kind` `'browser'`) while the data has no `proposals` at all.
- **section** ("Planner: show a notice outside Settings when Claude has proposed a change"): the optional prop `section` (the address's id); `'proposals'` passes `jumpTo="proposals-title"` to `SettingsView` when the proposals section is shown.

- **coding** ("Planner: a setting that turns on coding with AI"): `coding = codingOn(data)` (from `./codingSetting.ts`); `coding` is `<CodingSwitch>` with `on={coding}`, `onChange` calling `actions.codingWithAi`, and the areas props in **dev-areas** below (from `./CodingSwitch.tsx`); the agents' copies are `COPY_AGENTS` filtered to Claude alone while `coding` is false, so Let Qwen edit and Let Gemini edit show only with Coding with AI on.
- **dev-areas**: the Coding with AI section gets the live areas, the chosen development areas and `actions.devAreas` ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
The wording and the boxes of each part, which are in those files.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { codingOn } from './codingSetting.ts'
import { CodingSwitch } from './CodingSwitch.tsx'
=======
import { codingOn } from './codingSetting.ts'
import { liveAreas } from './areaOrder.ts'
import { CodingSwitch } from './CodingSwitch.tsx'
>>>>>>> REPLACE
<<<<<<< SEARCH
      coding={<CodingSwitch on={coding} onChange={(on) => { actions.codingWithAi(on) }} />}
=======
      coding={<CodingSwitch on={coding} onChange={(on) => { actions.codingWithAi(on) }} areas={liveAreas(data)}
        devAreas={data.settings.devAreas} onDevAreas={(ids) => { actions.devAreas(ids) }} />}
>>>>>>> REPLACE
```
