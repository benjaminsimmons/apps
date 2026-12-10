import { useState } from 'react'
import type { JSX, ReactNode } from 'react'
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
  const [focusId, setFocusId] = useState(props.task.focusId)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const changes: TaskChanges = {
      title,
      listId,
      due: due || null,
      remind: remind || null,
      repeat,
      notes,
    }
    
    if (props.extras) {
      changes.priority = priority
      changes.focusId = focusId || null
    }
    
    props.onSave(changes)
  }

  const isMyDay = props.task.myDay === props.today

  return (
    <aside className="detail" aria-labelledby="detail-title">
      <h2 id="detail-title">Task details</h2>
      
      <div className="detail-buttons">
        <button type="button" onClick={props.onMyDay}>
          {isMyDay ? 'Remove from My Day' : 'Add to My Day'}
        </button>
        
        {props.task.remind && (
          <button type="button" onClick={props.onReminderFile}>
            Download reminder
          </button>
        )}
        
        <button type="button" onClick={props.onDelete}>
          Delete task
        </button>
        
        <button type="button" onClick={props.onClose}>
          Close
        </button>
      </div>
      
      <form className="detail-form" onSubmit={handleSubmit}>
        <div className="detail-field">
          <label htmlFor="detail-title-input">Title</label>
          <input 
            id="detail-title-input" 
            type="text" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        
        <div className="detail-field">
          <label htmlFor="detail-list">List</label>
          <select 
            id="detail-list"
            value={listId}
            onChange={(e) => setListId(e.target.value)}
          >
            {props.lists.map(list => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>
        </div>
        
        <div className="detail-field">
          <label htmlFor="detail-due">Due date</label>
          <input 
            id="detail-due" 
            type="date" 
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </div>
        
        <div className="detail-field">
          <label htmlFor="detail-remind">Reminder</label>
          <input 
            id="detail-remind" 
            type="datetime-local" 
            value={remind}
            onChange={(e) => setRemind(e.target.value)}
          />
        </div>
        
        <div className="detail-field">
          <label htmlFor="detail-repeat">Repeat</label>
          <select 
            id="detail-repeat"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly')}
          >
            <option value="none">Does not repeat</option>
            <option value="daily">Every day</option>
            <option value="weekdays">Every weekday</option>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
            <option value="yearly">Every year</option>
          </select>
        </div>
        
        <div className="detail-field">
          <label htmlFor="detail-notes">Notes</label>
          <textarea 
            id="detail-notes" 
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        
        {props.extras && (
          <>
            <div className="detail-field">
              <label htmlFor="detail-priority">Priority</label>
              <select 
                id="detail-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as '' | 'high' | 'medium' | 'low')}
              >
                <option value="">No priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            
            <div className="detail-field">
              <label htmlFor="detail-focus">Focus plan</label>
              <select 
                id="detail-focus"
                value={focusId || ''}
                onChange={(e) => setFocusId(e.target.value || null)}
              >
                <option value="">Not in a Focus plan</option>
                {props.plans
                  .filter(plan => !plan.finished)
                  .map(plan => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name}
                    </option>
                  ))}
              </select>
            </div>
          </>
        )}
        
        <button type="submit">Save changes</button>
      </form>
      
      {props.children}
    </aside>
  )
}
