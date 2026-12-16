# planner ClaudeCopy.tsx

**File:** `src/planner/ClaudeCopy.tsx`
**Tests:** `tests/planner-ClaudeCopy.test.tsx`
**Depends on:** `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/persist.ts`

## Purpose
The Settings section that lets Claude work in the person's lists at the same time as them.
Claude reads the person's file but never writes it; it saves its changes to its own copy,
`planner-claude.json`, beside it, and loading merges that copy in (`loadData` in `persist.ts`).
This section makes that copy once, when the person asks
(#361 (Planner: merge Claude's own copy of the file, in a folder or in Drive)).
The copy must be made by Planner, not by Claude: in Google Drive, Planner can only read files it made.

## Interface
```ts
import type { JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'

export interface ClaudeCopyProps {
  store: TextStore
  data: PlannerData
}

/** The section, or null when tasks are kept in this browser, where Claude cannot reach them. */
export function ClaudeCopy(props: ClaudeCopyProps): JSX.Element | null
```

## Rules
- **browser-hidden**: when `store.kind` is `'browser'`, it returns `null` and never reads the store.
- **heading**: otherwise a `<section className="claude-copy" aria-labelledby="claude-copy-title">` with `<h2 id="claude-copy-title">` reading `Claude's own copy`, then a `<p>` reading `Claude can work in your lists at the same time as you. It reads your file but never changes it: it saves its changes to its own copy, planner-claude.json, next to your file, and Planner merges them in, the most recent change winning. Claude's changes show within a minute, or when you press Refresh.`
- **checks**: on first render it calls `hasClaudeCopy(store)` once; until that resolves, nothing else is shown.
- **none**: when there is no copy, a `<button type="button">` reading `Let Claude edit`. Pressing it disables the button and calls `startClaudeCopy(store, data)`; when that resolves, the button goes and the **on** text shows.
- **on**: when there is a copy, a `<p role="status">` reading `Claude's copy is on. To stop it, delete the file ending planner-claude.json from your folder or Google Drive.`
- **failed**: when `startClaudeCopy` rejects, the button is enabled again and a `<p role="alert">` reads `Claude's copy could not be made. Check that you are still signed in, then try again.`

## Shape
The imports are exactly:
```tsx
import { useEffect, useState, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import { hasClaudeCopy, startClaudeCopy } from './persist.ts'
```
State is one `useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')`. The hooks come before the early return:
```tsx
const [state, setState] = useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')
useEffect(() => {
  if (props.store.kind === 'browser') return
  let cancelled = false
  hasClaudeCopy(props.store).then((has) => { if (!cancelled) setState(has ? 'on' : 'none') })
  return () => { cancelled = true }
}, [props.store])
if (props.store.kind === 'browser') return null
```
The button's click handler is `() => { setState('making'); startClaudeCopy(props.store, props.data).then(() => setState('on'), () => setState('failed')) }`.
The button shows in the `none`, `making` and `failed` states, disabled in `making`.

## Out of scope
Deleting Claude's copy (the person deletes the file); what Claude writes into it (`scripts/planner_edit.ts`).
