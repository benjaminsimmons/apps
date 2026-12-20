import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from 'react'
import type { FocusPlan, LayoutField, PlannerList, Task, TaskLayout } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { shownFields } from './layouts.ts'
import { draftChanges, startDraft, type DetailDraft } from './detailDraft.ts'
import { TitleBox } from './TitleBox.tsx'
import { DetailButtons } from './DetailButtons.tsx'
import { DetailWhenFields } from './DetailWhenFields.tsx'
import { DetailNotesFields } from './DetailNotesFields.tsx'
import { DetailPlanFields } from './DetailPlanFields.tsx'
import { DetailNotesFull } from './DetailNotesFull.tsx'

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
  const [draft, setDraft] = useState(() => startDraft(props.task))
  const [saved, setSaved] = useState(false)
  const [layout, setLayout] = useState<string | null>(props.layoutId ?? null)
  const [notesFull, setNotesFull] = useState(false)

  // Helper to check if a field should be shown
  const show = (field: LayoutField) => shown.includes(field)

  const set = (part: Partial<DetailDraft>) => { setDraft((d) => ({ ...d, ...part })); setSaved(false) }
  const changes = (): TaskChanges => draftChanges(draft, props.extras)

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
      <DetailButtons changed={changed} hasReminder={draft.remind !== ''} onCancel={cancel} onClose={close} onReminder={downloadReminder}
        onDelete={() => { finished.current = true; props.onDelete() }} />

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
          value={draft.title}
          onChange={(v) => set({ title: v })}
        />

        <DetailWhenFields draft={draft} set={set} show={show} lists={props.lists} />
        <DetailNotesFields draft={draft} set={set} show={show} onFull={() => setNotesFull(true)} />
        {props.extras && <DetailPlanFields draft={draft} set={set} show={show} plans={props.plans} />}
        {saved && (
          <p role="status">Changes saved.</p>
        )}
      </form>

      {show('steps') && props.children}

      {notesFull && <DetailNotesFull notes={draft.notes} onChange={(notes) => set({ notes })} onDone={() => setNotesFull(false)} />}
    </aside>
  )
}
