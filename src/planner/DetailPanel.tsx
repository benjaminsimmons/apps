import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from 'react'
import type { FocusPlan, PlannerList, Task, TaskLayout } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { SIZES, formatTokens } from './estimates.ts'
import { shownFields } from './layouts.ts'
import { RepeatFields } from './RepeatFields.tsx'
import { TitleBox } from './TitleBox.tsx'
import { ClearDate } from './ClearDate.tsx'
import type { LayoutField, RepeatRule } from './types.ts'

export interface DetailPanelProps {
  task: Task
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  onSave: (changes: TaskChanges) => boolean
  onDelete: () => void
  onClose: () => void
  /** Makes the calendar file from the fields as they are now; they are already saved. */
  onReminderFile: (changes: TaskChanges) => void
  children?: ReactNode
  /** True while the phone menu is open over the page, so Tab cannot reach the panel behind it. */
  inert?: boolean
  /** The task layouts; the Layout switcher shows only when there is at least one. */
  layouts?: TaskLayout[]
  /** The layout of the task's list, which the panel opens with; null or left out shows all fields. */
  layoutId?: string | null
}

export function DetailPanel(props: DetailPanelProps): JSX.Element {
  const [title, setTitle] = useState(props.task.title)
  const [listId, setListId] = useState(props.task.listId)
  const [due, setDue] = useState(props.task.due ?? '')
  const [remind, setRemind] = useState(props.task.remind ?? '')
  const [repeat, setRepeat] = useState(props.task.repeat)
  const [rule, setRule] = useState<RepeatRule>(props.task.repeatRule ?? { every: 1, unit: 'weeks', days: [] })
  const [notes, setNotes] = useState(props.task.notes)
  const [doneWhen, setDoneWhen] = useState(props.task.doneWhen ?? '')
  
  const [priority, setPriority] = useState(props.task.priority)
  const [focusId, setFocusId] = useState(props.task.focusId ?? '')
  const [estimate, setEstimate] = useState<'' | 'H' | 'M' | 'L'>(props.task.estimate ?? '')
  const [tokens, setTokens] = useState(props.task.tokenEstimate !== undefined ? formatTokens(props.task.tokenEstimate) : '')
  const [tokensActual, setTokensActual] = useState(props.task.tokensActual !== undefined ? formatTokens(props.task.tokensActual) : '')
  
  const [confirming, setConfirming] = useState(false)
  const [saved, setSaved] = useState(false)
  const [layout, setLayout] = useState<string | null>(props.layoutId ?? null)
  const [notesFull, setNotesFull] = useState(false)
  
  // Helper to check if a field should be shown
  const show = (field: LayoutField) => shown.includes(field)
  
  const changes = (): TaskChanges => {
    const c: TaskChanges = { 
      title, 
      listId, 
      due: due === '' ? null : due, 
      remind: remind === '' ? null : remind, 
      repeat, 
      notes, 
      doneWhen 
    }
    if (repeat === 'custom') c.repeatRule = rule
    if (props.extras) {
      c.priority = priority
      c.focusId = focusId === '' ? null : focusId
      c.estimate = estimate === '' ? null : estimate
      c.tokenEstimate = tokens
      c.tokensActual = tokensActual
    }
    return c
  }
  
  // Determine the layout to use for showing fields
  const layoutToUse = props.layouts?.find(l => l.id === layout) ?? null
  const shown = shownFields(layoutToUse)
  
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(changes()))
  const changed = JSON.stringify(changes()) !== savedJson
  const finished = useRef(false)
  const saveOnLeave = useRef(() => {})
  
  useEffect(() => {
    saveOnLeave.current = () => {
      const c = changes()
      if (!finished.current && JSON.stringify(c) !== savedJson && c.title?.trim() !== '') props.onSave(c)
    }
  })
  
  useEffect(() => () => saveOnLeave.current(), [])
  
  const close = () => {
    const c = changes()
    if (!changed || props.onSave(c)) {
      finished.current = true
      props.onClose()
    }
  }
  
  const cancel = () => {
    finished.current = true
    props.onClose()
  }
  
  const downloadReminder = () => {
    const c = changes()
    if (changed) {
      if (!props.onSave(c)) return
      setSavedJson(JSON.stringify(c))
      setSaved(true)
    }
    props.onReminderFile(c)
  }
  
  const onKeyDown = (event: KeyboardEvent) => { 
    if (event.key === 'Escape') close() 
  }
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    close()
  }
  
  return (
    <aside 
      className="detail" 
      role="dialog" 
      aria-modal="true" 
      aria-labelledby="detail-title" 
      inert={props.inert === true} 
      onKeyDown={onKeyDown}
    >
      <div className="detail-top">
        <div className="detail-head">
          <h2 id="detail-title">Task details</h2>
          <div className="head-buttons">
            {changed && <button type="button" className="secondary" onClick={cancel}>Cancel changes</button>}
            <button type="button" className="secondary" onClick={close}>Close</button>
          </div>
        </div>
        
        <div className="detail-buttons">
          {remind !== '' && (
            <button 
              type="button" 
              className="secondary" 
              onClick={downloadReminder}
            >
              Download reminder
            </button>
          )}
          
          {confirming ? (
            <>
              <p>Delete this task? This cannot be undone.</p>
              <button 
                type="button" 
                className="danger" 
                onClick={() => { finished.current = true; props.onDelete() }}
              >
                Yes, delete this task
              </button>
              <button 
                type="button" 
                className="secondary" 
                onClick={() => setConfirming(false)}
              >
                Keep it
              </button>
            </>
          ) : (
            <button 
              type="button" 
              className="danger" 
              onClick={() => setConfirming(true)}
            >
              Delete task
            </button>
          )}
        </div>
      </div>
      
      {props.layouts && props.layouts.length > 0 && (
        <div className="field detail-layout">
          <label htmlFor="detail-layout">Layout</label>
          <select 
            id="detail-layout" 
            value={layout ?? ''}
            onChange={(e) => setLayout(e.target.value || null)}
          >
            <option value="">All fields</option>
            {props.layouts.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>
      )}
      
      <form className="detail-form" onSubmit={handleSubmit}>
        {/* Title always shows */}
        <label htmlFor="detail-title-input">Title</label>
        <TitleBox 
          id="detail-title-input" 
          value={title} 
          onChange={(v) => { setTitle(v); setSaved(false) }} 
        />
        
        {show('list') && (
          <>
            <label htmlFor="detail-list">List</label>
            <select 
              id="detail-list" 
              value={listId} 
              onChange={(e) => { setListId(e.target.value); setSaved(false) }}
            >
              {props.lists.map((list) => (
                <option key={list.id} value={list.id}>{list.name}</option>
              ))}
            </select>
          </>
        )}
        
        {show('due') && (
          <>
            <label htmlFor="detail-due">Due date</label>
            <span className="date-box">
              <input 
                id="detail-due" 
                type="date" 
                value={due} 
                onChange={(e) => { setDue(e.target.value); setSaved(false) }} 
              />
              <ClearDate box="detail-due" what="due date" />
            </span>
          </>
        )}
        
        {show('remind') && (
          <>
            <label htmlFor="detail-remind">Reminder</label>
            <span className="date-box">
              <input 
                id="detail-remind" 
                type="datetime-local" 
                value={remind} 
                onChange={(e) => { setRemind(e.target.value); setSaved(false) }} 
              />
              <ClearDate box="detail-remind" what="reminder" />
            </span>
          </>
        )}
        
        {show('repeat') && (
          <>
            <label htmlFor="detail-repeat">Repeat</label>
            <select 
              id="detail-repeat" 
              value={repeat} 
              onChange={(e) => { setRepeat(e.target.value as 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly'); setSaved(false) }}
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Every day</option>
              <option value="weekdays">Every weekday</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
              <option value="yearly">Every year</option>
              <option value="custom">Custom</option>
            </select>
            
            {repeat === 'custom' && (
              <RepeatFields 
                rule={rule} 
                onChange={(r) => { setRule(r); setSaved(false) }} 
              />
            )}
          </>
        )}
        
        {show('notes') && (
          <>
            <label htmlFor="detail-notes">Notes</label>
            <textarea 
              id="detail-notes" 
              className="notes-box" 
              rows={Math.min(20, Math.max(3, notes.split('\n').length + 1))}
              value={notes} 
              onChange={(e) => { setNotes(e.target.value); setSaved(false) }} 
            />
            <button type="button" className="secondary notes-open" onClick={() => setNotesFull(true)}>Open notes full screen</button>
          </>
        )}
        
        {show('doneWhen') && (
          <>
            <label htmlFor="detail-done-when">Done when</label>
            <input 
              id="detail-done-when" 
              type="text" 
              value={doneWhen} 
              onChange={(e) => { setDoneWhen(e.target.value); setSaved(false) }} 
            />
          </>
        )}
        
        {props.extras && show('priority') && (
          <>
            <label htmlFor="detail-priority">Priority</label>
            <select 
              id="detail-priority" 
              value={priority} 
              onChange={(e) => { setPriority(e.target.value as '' | 'high' | 'medium' | 'low'); setSaved(false) }}
            >
              <option value="">No priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </>
        )}
        
        {props.extras && show('focus') && (
          <>
            <label htmlFor="detail-focus">Focus plan</label>
            <select 
              id="detail-focus" 
              value={focusId} 
              onChange={(e) => { setFocusId(e.target.value); setSaved(false) }}
            >
              <option value="">Not in a Focus plan</option>
              {props.plans
                .filter(plan => !plan.finished && !plan.deleted)
                .map(plan => (
                  <option key={plan.id} value={plan.id}>{plan.name}</option>
                ))}
            </select>
          </>
        )}
        
        {props.extras && show('size') && (
          <>
            <label htmlFor="detail-estimate">Size</label>
            <select 
              id="detail-estimate" 
              value={estimate} 
              onChange={(e) => { setEstimate(e.target.value as '' | 'H' | 'M' | 'L'); setSaved(false) }}
            >
              <option value="">Not sized</option>
              {SIZES.map(size => (
                <option key={size.size} value={size.size}>{size.label}</option>
              ))}
            </select>
          </>
        )}
        
        {props.extras && show('tokens') && (
          <>
            <label htmlFor="detail-tokens">Tokens (estimate)</label>
            <input 
              id="detail-tokens" 
              type="text" 
              inputMode="decimal"
              value={tokens} 
              onChange={(e) => { setTokens(e.target.value); setSaved(false) }} 
            />
            
            <label htmlFor="detail-tokens-actual">Tokens (actual)</label>
            <input 
              id="detail-tokens-actual" 
              type="text" 
              inputMode="decimal"
              value={tokensActual} 
              onChange={(e) => { setTokensActual(e.target.value); setSaved(false) }} 
            />
          </>
        )}
        
        {saved && (
          <p role="status">Changes saved.</p>
        )}
      </form>
      
      {show('steps') && props.children}
      
      {notesFull && (
        <div className="notes-full" role="dialog" aria-label="Notes"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNotesFull(false) } }}>
          <textarea aria-label="Notes, full screen" autoFocus value={notes} onChange={(e) => { setNotes(e.target.value); setSaved(false) }} />
          <button type="button" className="notes-done" onClick={() => setNotesFull(false)}>Done</button>
        </div>
      )}
    </aside>
  )
}
