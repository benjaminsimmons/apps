# planner ClaudeCopy.tsx

**File:** `src/planner/ClaudeCopy.tsx`
**Tests:** `tests/planner-ClaudeCopy.test.tsx`, `tests/planner-ClaudeCopy-merged.test.tsx`
**Depends on:** `src/planner/agentCopies.ts`, `src/planner/workText.ts`, `src/planner/workTypes.ts`, `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/persist.ts`

## Purpose
The Settings section that lets Claude work in the person's lists at the same time as them.
Claude reads the person's file but never writes it; it saves its changes to its own copy,
`planner-claude.json`, beside it, and loading merges that copy in (`loadData` in `persist.ts`).
This section makes that copy once, when the person asks
(#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)),
and, while the copy is on, can show when it was last merged in ("Planner: show the copy-merged line in Settings").
The copy must be made by Planner, not by Claude: in Google Drive, Planner can only read files it made.

## Interface
```ts
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import type { AgentName } from './workTypes.ts'

export interface ClaudeCopyProps {
  store: TextStore
  data: PlannerData
  /** Whose copy the section is about; Claude when left out ("Planner: merge a copy file per agent, not only Claude's"). */
  agent?: AgentName
  /** The line saying when this copy was last merged in (`mergeLine` from `./copyMerge.ts`); left out for no line. */
  merged?: string
}

/** The section about one agent's copy, or null when tasks are kept in this browser, where Claude cannot reach them. */
export function ClaudeCopy(props: ClaudeCopyProps): JSX.Element | null
```

## Rules
- **browser-hidden**: when `store.kind` is `'browser'`, it returns `null` and never reads the store.
- **agent** ("Planner: merge a copy file per agent, not only Claude's"): the section is about `props.agent`, Claude (`'claude'`) when left out. Below, *Name* is `agentName(agent)` (from `./workText.ts`), *file* is `copyFile(agent)` (from `./agentCopies.ts`), and *title* is `agent + '-copy-title'`; for Claude they are `Claude`, `planner-claude.json` and `claude-copy-title`.
- **heading**: otherwise a `<section className="claude-copy" aria-labelledby={title}>` with `<h2 id={title}>` reading `Name's own copy`, then a `<p>` reading `Name can work in your lists at the same time as you. It reads your file but never changes it: it saves its changes to its own copy, file, next to your file, and Planner merges them in, the most recent change winning. Name's changes show within a minute, or when you press Refresh.`
- **checks**: on first render it calls `hasCopy(store, agent)` once; until that resolves, nothing else is shown.
- **none**: when there is no copy, a `<button type="button">` reading `Let Name edit`. Pressing it disables the button and calls `startCopy(store, data, agent)`; when that resolves, the button goes and the **on** text shows.
- **on**: when there is a copy, a `<p role="status">` reading `Name's copy is on. To stop it, delete the file ending file from your folder or Google Drive.`
- **merged**: in the **on** state only, when `merged` is given, a `<p className="copy-merged">` holding exactly the `merged` text comes straight after the on text. It has no `role`. With no copy, while checking, after a failure, or with `merged` left out, there is no such line.
- **failed**: when `startCopy` rejects, the button is enabled again and a `<p role="alert">` reads `Name's copy could not be made. Check that you are still signed in, then try again.`

## Shape
State is one `useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')`, set from `hasCopy` in a `useEffect` on `[props.store, agent]` that ignores a late answer; the hooks come before the early return for the browser.
The button shows in the `none`, `making` and `failed` states, disabled in `making`. The merged line shows in the `on` state, after the on text.

## Out of scope
Deleting Claude's copy (the person deletes the file); what Claude writes into it (`scripts/planner_edit.ts`); writing the merged line's words (`copyMerge.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  agent?: AgentName
}
=======
  agent?: AgentName
  /** The line saying when this copy was last merged in (`mergeLine` from `./copyMerge.ts`); left out for no line. */
  merged?: string
}
>>>>>>> REPLACE
<<<<<<< SEARCH
      )}
      
      {state === 'failed' && (
=======
      )}

      {state === 'on' && props.merged !== undefined && <p className="copy-merged">{props.merged}</p>}

      {state === 'failed' && (
>>>>>>> REPLACE
```
