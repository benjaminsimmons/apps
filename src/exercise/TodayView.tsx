import { useState, type JSX } from 'react'
import { dayLabel } from '../shared/dates.ts'
import type { DateString } from './types.ts'
import type { TodayItem } from './views.ts'
import type { LogInput } from './log.ts'
import { LogForm } from './LogForm.tsx'
import { useRest } from './useRest.ts'
import { RestBar, RestStart } from './RestTimer.tsx'
import { ExerciseLinks } from './ExerciseLinks.tsx'

export interface TodayViewProps {
  today: DateString
  /** `todayItems(data, today)`. */
  items: TodayItem[]
  /** True when at least one live plan is in use. */
  planInUse: boolean
  /** True when the sets were saved. */
  onLog: (input: LogInput) => boolean
}

export function TodayView(props: TodayViewProps): JSX.Element {
  const [open, setOpen] = useState<string | null>(null)
  const rest = useRest()
  
  if (props.items.length === 0) {
    if (!props.planInUse) {
      return (
        <section className="today" aria-labelledby="view-title">
          <h1 id="view-title">Today</h1>
          <p className="subtitle">{dayLabel(props.today)}</p>
          <p className="empty">No plan in use yet.</p>
          <p>
            <a href="#/exercise/templates">Start from a template</a> or <a href="#/exercise/plans">make your own plan</a>.
          </p>
          <p className="caution">Stop if anything hurts. Check with your doctor before starting a new exercise routine.</p>
        </section>
      )
    } else {
      return (
        <section className="today" aria-labelledby="view-title">
          <h1 id="view-title">Today</h1>
          <p className="subtitle">{dayLabel(props.today)}</p>
          <p className="empty">Nothing planned for today. Enjoy the rest.</p>
          <p><a href="#/exercise/plans">See your plans</a></p>
          <p className="caution">Stop if anything hurts. Check with your doctor before starting a new exercise routine.</p>
        </section>
      )
    }
  }

  return (
    <section className="today" aria-labelledby="view-title">
      <h1 id="view-title">Today</h1>
      <p className="subtitle">{dayLabel(props.today)}</p>
      <ul className="today-items">
        {props.items.map((t, i) => (
          <li key={t.key}>
            <div className="today-row">
              <a className="today-name" href={'#/exercise/library/' + encodeURIComponent(t.exercise.id)}>{t.exercise.name}</a>
              <span className="today-target">{t.target}</span>
              {t.done !== '' && <span className="today-done">{t.done}</span>}
              <button 
                type="button" 
                className="secondary" 
                aria-label={'Log ' + t.exercise.name} 
                aria-expanded={open === t.key} 
                onClick={() => setOpen(open === t.key ? null : t.key)}
              >
                Log
              </button>
              <ExerciseLinks exercise={t.exercise} />
            </div>
            {open === t.key && (
              <LogForm 
                idPrefix={'log-' + i} 
                exerciseId={t.exercise.id} 
                measures={t.measures} 
                start={t.start} 
                date={props.today} 
                submitLabel="Save sets"
                onSave={(input) => { const ok = props.onLog(input); if (ok) setOpen(null); return ok }} 
                onCancel={() => setOpen(null)} 
              >
                <RestStart rest={rest} />
              </LogForm>
            )}
          </li>
        ))}
      </ul>
      <RestBar rest={rest} />
      <p className="caution">Stop if anything hurts. Check with your doctor before starting a new exercise routine.</p>
    </section>
  )
}
