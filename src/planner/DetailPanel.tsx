import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from 'react'
import type { DateString, FocusPlan, PlannerList, Task } from './types.ts'
import type { TaskChanges } from './tasks.ts'

export interface DetailPanelProps {
  task: Task
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  today: DateString
  onSave: (changes: TaskChanges) => boolean
  onMyDay: () => void
  onDelete: () => void
  onClose: () => void
  onReminderFile: () => void
  children?: ReactNode
}

export function DetailPanel(props: DetailPanelProps): JSX.Element {
  const [title, setTitle] = useState(props.task.title)
  const [listId, setListId] = useState(props.task.listId)
  const [due, setDue] = useState(props.task.due ?? '')
  const [remind, setRemind] = useState(props.task.remind ?? '')
  const [repeat, setRepeat] = useState(props.task.repeat)
  const [notes, setNotes] = useState(props.task.notes)
  const [priority, setPriority] = useState(props.task.priority)
  const [focusId, setFocusId] = useState(props.task.focusId ?? '')
  const [confirming, setConfirming] = useState(false)
  const [saved, setSaved] = useState(false)
  
  const changes = (): TaskChanges => {
    const c: TaskChanges = { 
      title, 
      listId, 
      due: due === '' ? null : due, 
      remind: remind === '' ? null : remind, 
      repeat, 
      notes 
    }
    if (props.extras) { 
      c.priority = priority; 
      c.focusId = focusId === '' ? null : focusId 
    }
    return c
  }
  
  const [start] = useState(() => JSON.stringify(changes()))
  const savedJson = useRef(start)
  const finished = useRef(false)
  const saveOnLeave = useRef(() => {})
  
  useEffect(() => {
    saveOnLeave.current = () => {
      const c = changes()
      if (!finished.current && JSON.stringify(c) !== savedJson.current && c.title?.trim() !== '') {
        props.onSave(c)
      }
    }
  })
  
  useEffect(() => () => saveOnLeave.current(), [])
  
  const close = () => {
    const c = changes()
    if (JSON.stringify(c) === savedJson.current) { 
      finished.current = true
      props.onClose()
      return 
    }
    if (props.onSave(c)) { 
      savedJson.current = JSON.stringify(c)
      finished.current = true
      props.onClose() 
    }
  }
  
  const onKeyDown = (event: KeyboardEvent) => { 
    if (event.key === 'Escape') close() 
  }
  
  const inMyDay = props.task.myDay === props.today
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const c = changes()
    const success = props.onSave(c)
    if (success) {
      savedJson.current = JSON.stringify(c)
      setSaved(true)
      // Reset saved status after a delay to allow user to see the message
      setTimeout(() => setSaved(false), 2000)
    }
  }
  
  return (
    <aside className="detail" aria-labelledby="detail-title" onKeyDown={onKeyDown}>
      <div className="detail-head">
        <h2 id="detail-title">Task details</h2>
        <button type="button" className="secondary" onClick={close}>Close</button>
      </div>
      
      <div className="detail-buttons">
        <button 
          type="button" 
          className="secondary" 
          onClick={props.onMyDay}
        >
          {inMyDay ? 'Remove from My Day' : 'Add to My Day'}
        </button>
        
        {props.task.remind !== null && (
          <button 
            type="button" 
            className="secondary" 
            onClick={props.onReminderFile}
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
              onClick={() => { 
                finished.current = true; 
                props.onDelete() 
              }}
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
      
      <form className="detail-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="detail-title-input">Title</label>
          <input 
            id="detail-title-input" 
            type="text" 
            value={title} 
            onChange={(e) => { setTitle(e.target.value); setSaved(false) }} 
          />
        </div>
        
        <div>
          <label htmlFor="detail-list">List</label>
          <select 
            id="detail-list" 
            value={listId} 
            onChange={(e) => { setListId(e.target.value); setSaved(false) }}
          >
            {props.lists.map(list => (
              <option key={list.id} value={list.id}>{list.name}</option>
            ))}
          </select>
        </div>
        
        <div>
          <label htmlFor="detail-due">Due date</label>
          <input 
            id="detail-due" 
            type="date" 
            value={due} 
            onChange={(e) => { setDue(e.target.value); setSaved(false) }} 
          />
        </div>
        
        <div>
          <label htmlFor="detail-remind">Reminder</label>
          <input 
            id="detail-remind" 
            type="datetime-local" 
            value={remind} 
            onChange={(e) => { setRemind(e.target.value); setSaved(false) }} 
          />
        </div>
        
        <div>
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
          </select>
        </div>
        
        <div>
          <label htmlFor="detail-notes">Notes</label>
          <textarea 
            id="detail-notes" 
            value={notes} 
            onChange={(e) => { setNotes(e.target.value); setSaved(false) }} 
          />
        </div>
        
        {props.extras && (
          <>
            <div>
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
            </div>
            
            <div>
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
            </div>
          </>
        )}
        
        <button type="submit">Save changes</button>
        
        {saved && (
          <p role="status">Changes saved.</p>
        )}
      </form>
      
      {props.children}
    </aside>
  )
}
