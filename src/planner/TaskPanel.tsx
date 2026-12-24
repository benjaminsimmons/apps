import { useContext, useRef, useState, type JSX, type ReactNode } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { DetailNotesHandle, DetailPanelProps } from './DetailPanel.tsx'
import type { PlannerData, Task } from './types.ts'
import type { Actions } from './actions.ts'
import { downloadText } from '../shared/download.ts'
import { askGemini } from '../shared/gemini.ts'
import { liveLists } from './views.ts'
import { layouts, listLayout } from './layouts.ts'
import { liveFields } from './customFields.ts'
import { reminderIcs } from './ics.ts'
import { parseSteps, stepsPrompt } from './suggest.ts'
import { NOTES_UNREAD, notesPrompt, parseNotes, type NotesSuggestion } from './suggestNotes.ts'
import { NotesSuggest } from './NotesSuggest.tsx'
import { CARD_HEADING, cardPrompt, parseCard } from './suggestCard.ts'
import { CardSuggest } from './CardSuggest.tsx'
import { DetailPanel } from './DetailPanel.tsx'
import { StepsEditor } from './StepsEditor.tsx'
import { BranchReview } from './BranchReview.tsx'
import { WorkIssueBox } from './WorkIssueBox.tsx'
import { StartWorkButton } from './StartWorkButtons.tsx'
import { codingOn, isDevTask } from './codingSetting.ts'
import { claudeLow } from './agentSettings.ts'
import { AttachmentKeyContext, AttachmentStoreContext } from '../shared/attachContext.ts'
import { READINESS_MODEL, questionsNotes } from './readiness.ts'
import { checkReadiness } from './checkReadiness.ts'
import { ReadinessCheck } from './ReadinessCheck.tsx'

export interface TaskPanelProps {
  /** The open task, or null. Keep the panel on the page when it is null, so it knows Gemini is still answering. */
  task: Task | null
  data: PlannerData
  actions: Actions
  /** True while the phone menu covers the page. */
  inert: boolean
  geminiKey: string
  fetchFn: FetchLike
  /** Shows a message, such as why Gemini could not answer; '' clears it. */
  onNote: (text: string) => void
  onClose: () => void
  /** The page's messages, shown above the steps. */
  children: ReactNode
}

/** The open task's details, steps, reminder file and Gemini's suggested steps. */
export function TaskPanel(props: TaskPanelProps): JSX.Element | null {
  const { task, data, actions, onNote, onClose } = props
  const [suggesting, setSuggesting] = useState(false)
  const [writing, setWriting] = useState(false)
  const [offer, setOffer] = useState<{ taskId: string; suggestion: NotesSuggestion } | null>(null)
  const notesRef = useRef<DetailNotesHandle>(null)
  const [drafting, setDrafting] = useState(false)
  const [cardOffer, setCardOffer] = useState<{ taskId: string; card: string } | null>(null)
  const attachmentStore = useContext(AttachmentStoreContext)
  if (task === null) return null

  const suggest = async (wholeList: boolean) => {
    setSuggesting(true)
    try {
      const answer = await askGemini(props.fetchFn, props.geminiKey, stepsPrompt(task, data, wholeList))
      onNote('')
      actions.addSteps(task.id, parseSteps(answer))
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setSuggesting(false)
    }
  }
  const write = async () => {
    setWriting(true)
    try {
      const found = parseNotes(await askGemini(props.fetchFn, props.geminiKey, notesPrompt(task, data)))
      if (found === null) {
        onNote(NOTES_UNREAD)
      } else {
        onNote('')
        setOffer({ taskId: task.id, suggestion: found })
      }
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setWriting(false)
    }
  }
  const shown = offer !== null && offer.taskId === task.id ? offer.suggestion : null
  const accept = () => {
    if (shown === null) return
    if (shown.steps.length > 0) actions.addSteps(task.id, shown.steps)
    if (shown.notes !== '') notesRef.current?.addNotes(shown.notes)
    setOffer(null)
  }
  const draft = async () => {
    setDrafting(true)
    try {
      const card = parseCard(await askGemini(props.fetchFn, props.geminiKey, cardPrompt(task, data)))
      if (card === null) {
        onNote(NOTES_UNREAD)
      } else {
        onNote('')
        setCardOffer({ taskId: task.id, card })
      }
    } catch (e) {
      onNote(e instanceof Error ? e.message : String(e))
    } finally {
      setDrafting(false)
    }
  }
  const card = cardOffer !== null && cardOffer.taskId === task.id ? cardOffer.card : null
  const addCard = () => {
    if (card !== null && notesRef.current?.addNotes(CARD_HEADING + '\n\n' + card) === true) setCardOffer(null)
  }
  const saveReminder: DetailPanelProps['onReminderFile'] = (c) => {
    const ics = reminderIcs({ ...task, title: (c.title ?? task.title).trim(), notes: c.notes ?? task.notes, due: c.due ?? null,
      remind: c.remind ?? null, repeat: c.repeat ?? task.repeat, repeatRule: c.repeatRule }, new Date())
    if (ics) downloadText(document, 'planner-reminder.ics', ics, 'text/calendar')
  }
  // Start work, the work order, the branch review and the GitHub issue show only with Coding with AI on.
  const coding = codingOn(data)
  // On a development task, Gemini checks the task is ready in place of drafting a spec card.
  const devWork = coding && isDevTask(data, task)
  const checkReady = () => checkReadiness(task, data, attachmentStore, { id: task.id, title: task.title },
    (prompt, files) => askGemini(props.fetchFn, props.geminiKey, prompt, READINESS_MODEL, files))
  return (
    // Attachment fields keep their files in a folder named after this task.
    <AttachmentKeyContext.Provider value={{ id: task.id, title: task.title }}>
    <DetailPanel key={task.id} task={task} lists={liveLists(data)} plans={data.plans} fields={liveFields(data)} extras={data.settings.extras} repo={data.settings.repo} inert={props.inert}
      layouts={layouts(data)} layoutId={listLayout(data, task.listId)?.id ?? null} onSave={(changes) => actions.save(task.id, changes)}
      onDelete={() => { if (actions.remove(task.id)) onClose() }} onClose={onClose} onReminderFile={saveReminder} notesRef={notesRef} coding={coding} claudeLow={claudeLow(data)}
      onAddImage={(image, caption) => actions.attachImage(task.id, image, caption)} onRemoveImage={(imageId) => actions.removeImage(task.id, imageId)}>
      {props.children}
      {props.geminiKey !== '' && <NotesSuggest suggestion={shown} busy={writing} onAsk={() => { void write() }} onAccept={accept} onDiscard={() => setOffer(null)} />}
      {props.geminiKey !== '' && !devWork && <CardSuggest card={card} busy={drafting} onAsk={() => { void draft() }} onAccept={addCard} onDiscard={() => setCardOffer(null)} />}
      {props.geminiKey !== '' && devWork && <ReadinessCheck onCheck={checkReady} onAddQuestions={(questions) => notesRef.current?.addNotes(questionsNotes(questions)) === true} />}
      {coding && <>
        <StartWorkButton task={task} data={data} onStart={actions.startWork} />
        <BranchReview task={task} repo={data.settings.repo} fetchFn={props.fetchFn} geminiKey={props.geminiKey} onFindings={(branch, findings) => actions.geminiReview(task.id, branch, findings)} />
        <WorkIssueBox task={task} repo={data.settings.repo} fetchFn={props.fetchFn} />
      </>}
      <StepsEditor task={task} onAdd={(title) => actions.addStep(task.id, title)} onToggle={(id) => { actions.toggleStep(task.id, id) }}
        onDelete={(id) => { actions.deleteStep(task.id, id) }} onOrder={(ids) => { actions.orderSteps(task.id, ids) }}
        onMove={data.settings.moveButtons === true ? (id, direction) => { actions.moveStep(task.id, id, direction) } : undefined}
        onSuggest={props.geminiKey === '' ? null : suggest} suggesting={suggesting} />
    </DetailPanel>
    </AttachmentKeyContext.Provider>
  )
}
