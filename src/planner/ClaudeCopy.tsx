import { useEffect, useState, type JSX } from 'react'
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData } from './types.ts'
import { hasClaudeCopy, startClaudeCopy } from './persist.ts'

export interface ClaudeCopyProps {
  store: TextStore
  data: PlannerData
}

/** The section, or null when tasks are kept in this browser, where Claude cannot reach them. */
export function ClaudeCopy(props: ClaudeCopyProps): JSX.Element | null {
  const [state, setState] = useState<'checking' | 'none' | 'making' | 'on' | 'failed'>('checking')
  
  useEffect(() => {
    if (props.store.kind === 'browser') return
    let cancelled = false
    hasClaudeCopy(props.store).then((has) => { if (!cancelled) setState(has ? 'on' : 'none') })
    return () => { cancelled = true }
  }, [props.store])
  
  if (props.store.kind === 'browser') return null
  
  const handleClick = () => {
    setState('making')
    startClaudeCopy(props.store, props.data).then(
      () => setState('on'),
      () => setState('failed')
    )
  }
  
  return (
    <section className="claude-copy" aria-labelledby="claude-copy-title">
      <h2 id="claude-copy-title">Claude's own copy</h2>
      <p>
        Claude can work in your lists at the same time as you. It reads your file but never changes it: 
        it saves its changes to its own copy, planner-claude.json, next to your file, and Planner merges 
        them in, the most recent change winning. Claude's changes show within a minute, or when you press Refresh.
      </p>
      
      {state === 'checking' && null}
      
      {(state === 'none' || state === 'making' || state === 'failed') && (
        <button 
          type="button" 
          onClick={handleClick} 
          disabled={state === 'making'}
        >
          Let Claude edit
        </button>
      )}
      
      {state === 'on' && (
        <p role="status">
          Claude's copy is on. To stop it, delete the file ending planner-claude.json from your folder or Google Drive.
        </p>
      )}
      
      {state === 'failed' && (
        <p role="alert">
          Claude's copy could not be made. Check that you are still signed in, then try again.
        </p>
      )}
    </section>
  )
}
