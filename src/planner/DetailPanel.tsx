import { useEffect, useImperativeHandle, useRef, useState, type JSX, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import type { CustomField, FocusPlan, LayoutField, PlannerList, Task, TaskLayout } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { LAYOUT_FIELDS, shownFields } from './layouts.ts'
import { draftChanges, startDraft, type DetailDraft } from './detailDraft.ts'
import { TitleBox } from './TitleBox.tsx'
import { DetailButtons } from './DetailButtons.tsx'
import { DetailField } from './DetailField.tsx'
import { DetailNotesFull } from './DetailNotesFull.tsx'
import { usePopupFocus } from './popupFocus.ts'
import { TaskScreenshots } from './TaskScreenshots.tsx'
import { AddImageButton } from './AddImageButton.tsx'
import { beforeLeaving } from '../shared/leaving.ts'

export interface DetailPanelProps {
  task: Task
  /** Where the task's work order stands, shown after its fields. */
  work?: ReactNode
  lists: PlannerList[]
  plans: FocusPlan[]
  extras: boolean
  onSave: (changes: TaskChanges) => boolean
  onDelete: () => void
  onClose: () => void
  /** Makes the calendar file from the fields as they are now; they are already saved. */
  onReminderFile: (changes: TaskChanges) => void
  /** Opens Google Calendar with the reminder, from the task as it is now. */
  onReminderCalendar: (changes: TaskChanges) => void
  children?: ReactNode
  /** True while the phone menu is open over the page, so Tab cannot reach the panel behind it. */
  inert?: boolean
  /** The task layouts; the Layout switcher shows only when there is at least one. */
  layouts?: TaskLayout[]
  /** The layout of the task's list, used when the task has none of its own; null or left out shows all fields. */
  layoutId?: string | null
  /** Shows Waiting for you even when it is not set: App Builder, whose page lists what waits, asks for it. */
  waitingField?: boolean
  /** The custom fields, in order. */
  fields?: CustomField[]
  /** The repository from Settings, for the Spec cards and Branch links. */
  repo?: string
  /** Lets the page add notes the person accepted from Gemini: after the Notes box's text, saved at once. */
  notesRef?: Ref<DetailNotesHandle>
  /** Adds an image the person chose, with its caption, to the task; false when it could not be added. Left out, there is no Add image. */
  onAddImage?: (image: string, caption: string) => boolean
  /** Takes an image off the task, after the person has confirmed; false when it could not be. Left out, there is no Remove. */
  onRemoveImage?: (imageId: string) => boolean
}

export interface DetailNotesHandle {
  /** Adds `text` after the notes as typed so far and saves the notes; false when they could not be saved. */
  addNotes: (text: string) => boolean
}

export function DetailPanel(props: DetailPanelProps): JSX.Element {
  const [draft, setDraft] = useState(() => startDraft(props.task))
  const [saved, setSaved] = useState(false)
  const [notesFull, setNotesFull] = useState(false)

  const set = (part: Partial<DetailDraft>) => { setDraft((d) => ({ ...d, ...part })); setSaved(false) }
  const changes = (): TaskChanges => draftChanges(draft, props.extras)

  // The task's own layout when it is still there, otherwise its list's.
  const own = props.layouts?.find((l) => l.id === draft.layoutId)
  const layoutToUse = own ?? props.layouts?.find((l) => l.id === props.layoutId) ?? null
  const shown = [...new Set(shownFields(layoutToUse, props.fields))]
  const extra = (field: LayoutField) => LAYOUT_FIELDS.some((f) => f.field === field && f.extras)
  // As it was when the details opened, so the field does not go while they are open.
  const [waits] = useState(props.waitingField === true || (props.task.waiting ?? null) !== null)
  const order = shown.filter((field) => (props.extras || !extra(field)) && (waits || field !== 'waiting'))
  // The steps have a form of their own, so the fields after them go in a second one.
  const steps = order.includes('steps') ? order.indexOf('steps') : order.length
  const drawn = (fields: LayoutField[]) => fields.map((field) => (
    <DetailField key={field} field={field} task={props.task} draft={draft} set={set} lists={props.lists} plans={props.plans}
      customFields={props.fields ?? []} onFullNotes={() => setNotesFull(true)} repo={props.repo} />
  ))
  const after = order.slice(steps + 1)

  const [savedJson, setSavedJson] = useState(() => JSON.stringify(changes()))
  const changed = JSON.stringify(changes()) !== savedJson
  const finished = useRef(false)
  const saveOnLeave = useRef(() => {})

  useEffect(() => {
    saveOnLeave.current = () => {
      const c = changes()
      if (finished.current || JSON.stringify(c) === savedJson || c.title?.trim() === '') return
      if (props.onSave(c) || c.custom === undefined) return
      // A custom value that cannot be saved must not take the other changes with it: save each on its own, the wrong one last so its message shows.
      const { custom, ...rest } = c
      props.onSave(rest)
      const wrong = Object.entries(custom).filter(([id, value]) => !props.onSave({ custom: { [id]: value } }))
      if (wrong.length > 0) props.onSave({ custom: Object.fromEntries(wrong) })
    }
  })

  // Going to another app, or Back to one, is a new page, which does not close this panel first.
  useEffect(() => {
    const stop = beforeLeaving(() => saveOnLeave.current())
    return () => { stop(); saveOnLeave.current() }
  }, [])
  const { ref: popupRef, keepTabInside } = usePopupFocus<HTMLElement>()

  useImperativeHandle(props.notesRef, () => ({
    addNotes(text: string) {
      const notes = draft.notes.trim() === '' ? text : draft.notes.trimEnd() + '\n\n' + text
      if (!props.onSave({ notes })) return false
      setDraft((d) => ({ ...d, notes }))
      setSavedJson((s) => JSON.stringify({ ...(JSON.parse(s) as TaskChanges), notes }))
      return true
    },
  }))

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

  /** Saves the changes first, so the calendar gets the task as it shows. */
  const sendReminder = (send: (c: TaskChanges) => void) => {
    const c = changes()
    if (changed) {
      if (!props.onSave(c)) return
      setSavedJson(JSON.stringify(c))
      setSaved(true)
    }
    send(c)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close()
    keepTabInside(event)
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
      ref={popupRef}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <DetailButtons changed={changed} hasReminder={draft.remind !== ''} onCancel={cancel} onClose={close} onReminder={() => sendReminder(props.onReminderFile)} onCalendar={() => sendReminder(props.onReminderCalendar)}
        onDelete={() => { finished.current = true; props.onDelete() }} />

      {props.layouts && props.layouts.length > 0 && (
        <div className="field detail-layout">
          <label htmlFor="detail-layout">Layout</label>
          <select
            id="detail-layout"
            value={own?.id ?? ''}
            onChange={(e) => set({ layoutId: e.target.value })}
          >
            <option value="">The list's layout</option>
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

        {drawn(order.slice(0, steps))}
        {saved && (
          <p role="status">Changes saved.</p>
        )}
      </form>

      {steps < order.length && props.children}

      {after.length > 0 && <form className="detail-form" aria-label="More fields" onSubmit={handleSubmit}>{drawn(after)}</form>}

      {props.work}

      <TaskScreenshots task={props.task} onRemove={props.onRemoveImage} />

      {props.onAddImage && <AddImageButton onAdd={props.onAddImage} />}

      {notesFull && <DetailNotesFull notes={draft.notes} onChange={(notes) => set({ notes })} onDone={() => setNotesFull(false)} />}
    </aside>
  )
}
