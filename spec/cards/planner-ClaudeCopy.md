# planner ClaudeCopy.tsx

**File:** `src/planner/ClaudeCopy.tsx`
**Tests:** `tests/planner-ClaudeCopy.test.tsx`
**Depends on:** `src/planner/agentCopies.ts`, `src/planner/workText.ts`, `src/planner/workTypes.ts`, `src/shared/storage.ts`, `src/planner/types.ts`, `src/planner/persist.ts`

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
- **agent** ("Planner: merge a copy file per agent, not only Claude's"): the section is about `props.agent`, Claude (`'claude'`) when left out. Below, *Name* is `agentName(agent)` (from `./workText.ts`), *file* is `copyFile(agent)` (from `./agentCopies.ts`), and *title* is `agent + '-copy-title'`; for Claude they are `Claude`, `planner-claude.json` and `claude-copy-title`.
- **heading**: otherwise a `<section className="claude-copy" aria-labelledby={title}>` with `<h2 id={title}>` reading `Name's own copy`, then a `<p>` reading `Name can work in your lists at the same time as you. It reads your file but never changes it: it saves its changes to its own copy, file, next to your file, and Planner merges them in, the most recent change winning. Name's changes show within a minute, or when you press Refresh.`
- **checks**: on first render it calls `hasCopy(store, agent)` once; until that resolves, nothing else is shown.
- **none**: when there is no copy, a `<button type="button">` reading `Let Name edit`. Pressing it disables the button and calls `startCopy(store, data, agent)`; when that resolves, the button goes and the **on** text shows.
- **on**: when there is a copy, a `<p role="status">` reading `Name's copy is on. To stop it, delete the file ending file from your folder or Google Drive.`
- **failed**: when `startCopy` rejects, the button is enabled again and a `<p role="alert">` reads `Name's copy could not be made. Check that you are still signed in, then try again.`

## Shape
State is one `useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')`, set from `hasCopy` in a `useEffect` on `[props.store, agent]` that ignores a late answer; the hooks come before the early return for the browser.
The button shows in the `none`, `making` and `failed` states, disabled in `making`.

## Out of scope
Deleting Claude's copy (the person deletes the file); what Claude writes into it (`scripts/planner_edit.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useEffect, useState, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import { hasCopy, startCopy } from './persist.ts'
import { copyFile } from './agentCopies.ts'
import { agentName } from './workText.ts'
import type { AgentName } from './workTypes.ts'

export interface ClaudeCopyProps {
  store: TextStore
  data: PlannerData
  /** Whose copy the section is about; Claude when left out ("Planner: merge a copy file per agent, not only Claude's"). */
  agent?: AgentName
}

/** The section about one agent's copy, or null when tasks are kept in this browser, where Claude cannot reach them. */
export function ClaudeCopy(props: ClaudeCopyProps): JSX.Element | null {
  const agent = props.agent ?? 'claude'
  const name = agentName(agent)
  const file = copyFile(agent)
  const title = agent + '-copy-title'
  const [state, setState] = useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')
  
  useEffect(() => {
    if (props.store.kind === 'browser') return
    let cancelled = false
    hasCopy(props.store, agent).then((has) => { if (!cancelled) setState(has ? 'on' : 'none') })
    return () => { cancelled = true }
  }, [props.store, agent])
  
  if (props.store.kind === 'browser') return null
  
  const handleClick = () => {
    setState('making')
    startCopy(props.store, props.data, agent).then(
      () => setState('on'),
      () => setState('failed')
    )
  }
  
  return (
    <section className="claude-copy" aria-labelledby={title}>
      <h2 id={title}>{name}'s own copy</h2>
      <p>
        {name} can work in your lists at the same time as you. It reads your file but never changes it:
        it saves its changes to its own copy, {file}, next to your file, and Planner merges
        them in, the most recent change winning. {name}'s changes show within a minute, or when you press Refresh.
      </p>
      
      {state === 'checking' && null}
      
      {(state === 'none' || state === 'making' || state === 'failed') && (
        <button 
          type="button" 
          onClick={handleClick} 
          disabled={state === 'making'}
        >
          Let {name} edit
        </button>
      )}
      
      {state === 'on' && (
        <p role="status">
          {name}'s copy is on. To stop it, delete the file ending {file} from your folder or Google Drive.
        </p>
      )}
      
      {state === 'failed' && (
        <p role="alert">
          {name}'s copy could not be made. Check that you are still signed in, then try again.
        </p>
      )}
    </section>
  )
}
```
