# planner SettingsPage.tsx

**File:** `src/planner/SettingsPage.tsx`
**Tests:** `tests/planner-SettingsPage.test.tsx`, `tests/planner-SettingsPage-copyMerge.test.tsx`
**Depends on:** `src/planner/agentCopies.ts`, `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/actions.ts`, `src/planner/layouts.ts`, `src/planner/SettingsView.tsx`, `src/planner/ClaudeCopy.tsx`, `src/planner/LayoutsEditor.tsx`, `src/planner/AreasEditor.tsx`, `src/planner/customFields.ts`, `src/planner/CustomFieldsEditor.tsx`, `src/planner/ProposalsPanel.tsx`, `src/planner/copyMerge.ts`

## Purpose
Planner's Settings page: it joins `SettingsView` to the data and the actions, with Claude's own copy, the task layouts and the areas inside it.

## Interface
```ts
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { Actions } from './actions.ts'
import type { CopyMerge } from './copyMerge.ts'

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
  /** The section to open at, from the page's address; `'proposals'` opens at the proposed changes. */
  section?: string | null
  /** When Claude's copy was last merged in (`copyMerge` from `usePlanner`); left out before any merge. */
  copyMerge?: CopyMerge
}

export function SettingsPage(props: SettingsPageProps): JSX.Element
```

## Rules
- **settings**: `SettingsView` gets where the data is saved, the planning extras, the move buttons setting and the Gemini key, each calling its action or the callback given in the props.
- **areas**: `AreasEditor` is the child of `SettingsView`, so it shows only with the planning extras on.
- **layouts**: `LayoutsEditor` is passed as `layouts`, with the saved layouts.
- **claude** ("Planner: merge a copy file per agent, not only Claude's"): one `ClaudeCopy` for each agent in `COPY_AGENTS` (from `./agentCopies.ts`), in that order, each with its `agent`, is passed together as `claude`, except when `store.kind` is `'browser'`, where no agent can reach the file; then `claude` is left out, so the section menu does not list it.
- **copy-merged** ("Planner: show the copy-merged line in Settings"): the `ClaudeCopy` for `'claude'` gets `merged={mergeLine(props.copyMerge, new Date())}` (from `./copyMerge.ts`); the other agents' get no `merged`. Example: with no `copyMerge`, Claude's section (once its copy is on) reads `Claude's copy has not been merged in yet.`
- **custom-fields**: `CustomFieldsEditor` shows before the task layouts, which are given the same fields.
- **repo** ("Planner: link a task's spec cards and branch"): `SettingsView` gets `repo={data.settings.repo}` and `onRepo={actions.repo}`.
- **proposals** ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"): `ProposalsPanel` with the data, `onAccept` calling `actions.acceptProposal` and `onDismiss` calling `actions.dismissProposal`, is passed as `proposals`, except in this browser (`store.kind` `'browser'`) while the data has no `proposals` at all.
- **section** ("Planner: show a notice outside Settings when Claude has proposed a change"): the optional prop `section` (the address's id); `'proposals'` passes `jumpTo="proposals-title"` to `SettingsView` when the proposals section is shown.

## Out of scope
The wording and the boxes of each part, which are in those files. Updating the merged line's words while the page stays open with nothing else changing.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { ProposalsPanel } from './ProposalsPanel.tsx'
=======
import { ProposalsPanel } from './ProposalsPanel.tsx'
import { mergeLine, type CopyMerge } from './copyMerge.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  section?: string | null
}
=======
  section?: string | null
  /** When Claude's copy was last merged in (`copyMerge` from `usePlanner`); left out before any merge. */
  copyMerge?: CopyMerge
}
>>>>>>> REPLACE
<<<<<<< SEARCH
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <>{COPY_AGENTS.map((a) => <ClaudeCopy key={a} agent={a} store={store} data={data} />)}</>} proposals={proposals}
=======
      hasGeminiKey={props.geminiKey !== ''} onGeminiKey={props.onGeminiKey} claude={store.kind === 'browser' ? undefined : <>{COPY_AGENTS.map((a) => <ClaudeCopy key={a} agent={a} store={store} data={data}
        merged={a === 'claude' ? mergeLine(props.copyMerge, new Date()) : undefined} />)}</>} proposals={proposals}
>>>>>>> REPLACE
```
