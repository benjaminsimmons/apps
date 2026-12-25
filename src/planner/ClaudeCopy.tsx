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
  /** The line saying when this copy was last merged in (`mergeLine` from `./copyMerge.ts`); left out for no line. */
  merged?: string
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

      {state === 'on' && props.merged !== undefined && <p className="copy-merged">{props.merged}</p>}

      {state === 'failed' && (
        <p role="alert">
          {name}'s copy could not be made. Check that you are still signed in, then try again.
        </p>
      )}
    </section>
  )
}
