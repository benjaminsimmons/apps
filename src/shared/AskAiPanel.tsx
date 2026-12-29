import { useEffect, useState } from 'react'
import type { FormEvent, JSX } from 'react'
import { AI_TASKS, AI_TASK_LABELS, buildPrompt, type AiTask } from './aiPrompt.ts'
import { claudeUrl } from './askClaude.ts'
import { answerFileName, boxedPage, canParse, readAnswer, type AiAnswer } from './aiAnswer.ts'
import { livePages, pageName, type SavedPage } from './savedPages.ts'
import { answerChanges, pickAnswer } from './answerPick.ts'
import { downloadText } from './download.ts'
import { todayString } from './dates.ts'

export interface AskAiContext {
  /** Shown beside its tick box and as the heading inside the prompt, such as `The last four weeks of logs`. */
  label: string
  text: string
}

export interface AskAiPanelProps {
  appName: string
  schemaUrl: string
  /** The context the app offers, in the order shown. Each starts ticked. */
  context: AskAiContext[]
  /** Which task is picked first. */
  task: AiTask
  /** Sends a prompt to Gemini and gives its answer; left out when Gemini is not set up, and then both Gemini buttons are hidden. */
  askGemini?: (prompt: string) => Promise<string>
  /** True when a text is the app's own data file, as Restore reads it. Without it, any JSON object passes. */
  isFile?: (text: string) => boolean
  /** Today, YYYY-MM-DD, for the downloaded file's name. Without it, `todayString()`. */
  today?: string
  /** Applies a file Gemini wrote; gives how many items changed, or null when it could not. Without it, there is no Apply button. */
  onApply?: (text: string) => number | null
  /** The app's data now, to list what Gemini's file changes so the person picks which to apply. Without it, Apply applies the whole file. */
  current?: unknown
  /** Puts back what the last applied file changed; true when it worked. */
  onUndo?: () => boolean
  /** The kept web pages, deleted ones included. */
  pages?: SavedPage[]
  /** Keeps a web page under a name; true when it was kept. Without it, pages cannot be kept and there is no Saved pages list. */
  onSavePage?: (name: string, html: string) => boolean
  onRenamePage?: (id: string, name: string) => boolean
  onDeletePage?: (id: string) => boolean
}

export const IMPROVE_START = 'Rewrite this request to an AI so it is clear and specific. Keep its meaning. Reply with only the rewritten request.\n'
export const APPLY_FAILED = "Gemini's changes could not be applied."

const isJsonObject = canParse((text: string) => {
  const value: unknown = JSON.parse(text)
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('not an object')
  return value
})

/** The app's schema, made compact, for Gemini; '' when it cannot be read. */
export async function loadSchema(url: string): Promise<string> {
  try {
    const response = await fetch(url)
    if (!response.ok) return ''
    return JSON.stringify(JSON.parse(await response.text()))
  } catch {
    return ''
  }
}

/** Opens the text in a new tab through a Blob URL, which is let go a minute later. */
function openInNewTab(text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function AskAiPanel(props: AskAiPanelProps): JSX.Element {
  const [task, setTask] = useState<AiTask>(props.task)
  const [request, setRequest] = useState('')
  const [context, setContext] = useState<Record<string, boolean>>(
    Object.fromEntries(props.context.map((part) => [part.label, true]))
  )
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<AiAnswer | null>(null)
  const [applied, setApplied] = useState<'no' | 'yes' | 'undone'>('no')
  const [naming, setNaming] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const [schemaText, setSchemaText] = useState('')
  useEffect(() => {
    let live = true
    void loadSchema(props.schemaUrl).then((text) => { if (live) setSchemaText(text) })
    return () => { live = false }
  }, [props.schemaUrl])
  const [picked, setPicked] = useState<string[]>([])

  const input = {
    appName: props.appName,
    task,
    request,
    schemaUrl: props.schemaUrl,
    context: props.context.filter((part) => context[part.label]),
  }
  const prompt = buildPrompt({ ...input, schemaText })

  const callGemini = (text: string | Promise<string>, done: (reply: string) => void) => {
    const send = props.askGemini
    if (send === undefined) return
    setBusy(true)
    setResult({ text: 'Asking Gemini…', failed: false })
    Promise.resolve(text).then(send).then(
      (reply) => { setBusy(false); done(reply) },
      (error: unknown) => { setBusy(false); setResult({ text: 'Gemini did not answer: ' + (error instanceof Error ? error.message : String(error)), failed: true }) },
    )
  }
  const ask = () => {
    const sent = task
    const withSchema = loadSchema(props.schemaUrl).then((schemaText) => buildPrompt({ ...input, schemaText }))
    callGemini(withSchema, (reply) => {
      const read = readAnswer(sent, reply, props.isFile ?? isJsonObject)
      if (read.kind === 'unreadable') {
        setAnswer(read.text === undefined ? null : { kind: 'words', text: read.text })
        setResult({ text: read.message, failed: true })
        return
      }
      setAnswer(read)
      if (read.kind === 'file') setPicked(answerChanges(props.current, read.text).map((change) => change.key))
      setApplied('no')
      setNaming(null)
      setResult({ text: 'Gemini answered.', failed: false })
    })
  }
  const improve = () => callGemini(IMPROVE_START + request.trim(), (reply) => { setRequest(reply.trim()); setResult({ text: 'Wording improved. Check it before you send it.', failed: false }) })

  const apply = (text: string) => {
    if (props.onApply === undefined) return
    const n = props.onApply(text)
    if (n === null) {
      setResult({ text: APPLY_FAILED, failed: true })
      return
    }
    setApplied('yes')
    setResult({ text: "Applied Gemini's changes: " + n + (n === 1 ? ' item' : ' items') + ' changed.', failed: false })
  }
  const undo = () => {
    if (props.onUndo === undefined) return
    if (props.onUndo()) {
      setApplied('undone')
      setResult({ text: "Gemini's changes were undone.", failed: false })
    }
  }
  const savePage = (e: FormEvent, html: string) => {
    e.preventDefault()
    if (props.onSavePage === undefined || naming === null) return
    if (props.onSavePage(naming, html)) {
      setNaming(null)
      setResult({ text: 'Page saved.', failed: false })
    }
  }
  const rename = (e: FormEvent) => {
    e.preventDefault()
    if (props.onRenamePage === undefined || renaming === null) return
    if (props.onRenamePage(renaming.id, renaming.name)) setRenaming(null)
  }
  const remove = (page: SavedPage) => {
    if (props.onDeletePage === undefined) return
    if (window.confirm('Delete the page "' + page.name + '"?')) props.onDeletePage(page.id)
  }
  const pages = livePages(props.pages)

  return (
    <section className="ask-ai" aria-labelledby="ask-ai-title">
      <h2 id="ask-ai-title">Ask an AI</h2>

      <fieldset>
        <legend>What should it do?</legend>
        {AI_TASKS.map((t) => (
          <label key={t}>
            <input type="radio" name="ask-ai-task" checked={task === t} onChange={() => setTask(t)} />
            {AI_TASK_LABELS[t]}
          </label>
        ))}
      </fieldset>

      <label htmlFor="ask-ai-request">What do you want?</label>
      <textarea id="ask-ai-request" rows={3} value={request} onChange={(e) => setRequest(e.target.value)} />

      {props.context.length > 0 && (
        <fieldset>
          <legend>What it may see</legend>
          {props.context.map((part) => (
            <label key={part.label}>
              <input
                type="checkbox"
                checked={context[part.label]}
                onChange={(e) => setContext({ ...context, [part.label]: e.target.checked })}
              />
              {part.label}
            </label>
          ))}
        </fieldset>
      )}
      {task === 'change-data' && props.context.length > 0 && props.context.every((part) => !context[part.label]) && (
        <p className="hint">Gemini can only change what it can see. Tick at least one box under What it may see.</p>
      )}

      <details>
        <summary>The prompt</summary>
        <pre>{prompt}</pre>
      </details>

      <div className="choices">
        <button type="button" onClick={() => {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(prompt).then(
              () => setResult({ text: 'Prompt copied. Paste it into any AI.', failed: false }),
              () => setResult({ text: 'Copying did not work. Select the prompt and copy it.', failed: false })
            )
          } else {
            setResult({ text: 'Copying did not work. Select the prompt and copy it.', failed: false })
          }
        }}>
          Copy prompt
        </button>
        <a href={claudeUrl(prompt)} target="_blank" rel="noreferrer">Open in Claude</a>
        {props.askGemini !== undefined && (
          <>
            <button type="button" disabled={!request.trim() || busy} onClick={improve}>
              Improve my wording with Gemini
            </button>
            <button type="button" disabled={busy} onClick={ask}>
              Ask Gemini here
            </button>
          </>
        )}
      </div>

      {result?.failed === true
        ? <p role="alert" className="message">{result.text}</p>
        : <p role="status">{result?.text ?? ''}</p>}

      {answer?.kind === 'file' && props.onApply !== undefined && props.current !== undefined && applied === 'no' && (
        <fieldset className="ai-changes">
          <legend>Gemini's changes</legend>
          {answerChanges(props.current, answer.text).length === 0 && <p className="hint">Gemini's file changes nothing.</p>}
          {answerChanges(props.current, answer.text).map((change) => (
            <label key={change.key}>
              <input
                type="checkbox"
                checked={picked.includes(change.key)}
                onChange={(event) => setPicked(event.target.checked ? [...picked, change.key] : picked.filter((key) => key !== change.key))}
              />
              {' ' + change.label + (change.isNew ? ' (new)' : ' (changed)')}
            </label>
          ))}
        </fieldset>
      )}

      {answer?.kind === 'file' && (
        <div className="choices">
          <button type="button" onClick={() => downloadText(document, answerFileName(props.appName, props.today ?? todayString()), answer.text, 'application/json')}>
            Download Gemini's file
          </button>
          {props.onApply !== undefined && applied === 'no' && (
            <button type="button" disabled={props.current !== undefined && picked.length === 0} onClick={() => apply(props.current === undefined ? answer.text : pickAnswer(answer.text, picked))}>Apply Gemini's changes</button>
          )}
          {props.onUndo !== undefined && applied === 'yes' && (
            <button type="button" className="secondary" onClick={undo}>Undo</button>
          )}
        </div>
      )}

      {answer?.kind === 'page' && (
        <div className="choices">
          <button type="button" onClick={() => openInNewTab(boxedPage(answer.html), 'text/html')}>Open Gemini's page</button>
          {props.onSavePage !== undefined && naming === null && (
            <button type="button" className="secondary" onClick={() => setNaming(pageName(request))}>Save this page</button>
          )}
          {naming !== null && (
            <form onSubmit={(e) => savePage(e, answer.html)}>
              <label htmlFor="ask-ai-page-name">Page name</label>
              <input id="ask-ai-page-name" value={naming} onChange={(e) => setNaming(e.target.value)} />
              <button type="submit">Save page</button>
              <button type="button" className="secondary" onClick={() => setNaming(null)}>Cancel</button>
            </form>
          )}
        </div>
      )}

      {answer?.kind === 'words' && (
        <div className="choices">
          <button type="button" onClick={() => openInNewTab(answer.text, 'text/plain;charset=utf-8')}>Open Gemini's answer</button>
        </div>
      )}

      {props.onSavePage !== undefined && (
        <section aria-labelledby="saved-pages-title">
          <h3 id="saved-pages-title">Saved pages</h3>
          {pages.length === 0 ? (
            <p className="empty">No saved pages yet.</p>
          ) : (
            <ul className="saved-pages">
              {pages.map((page) => (
                <li key={page.id}>
                  {renaming?.id === page.id ? (
                    <form onSubmit={rename}>
                      <label htmlFor={'rename-' + page.id}>New name</label>
                      <input id={'rename-' + page.id} value={renaming.name} onChange={(e) => setRenaming({ id: page.id, name: e.target.value })} />
                      <button type="submit">Save name</button>
                      <button type="button" className="secondary" onClick={() => setRenaming(null)}>Cancel</button>
                    </form>
                  ) : (
                    <>
                      <span className="name">{page.name}</span>
                      <span className="facts">Saved {page.savedOn}</span>
                      <button type="button" aria-label={'Open ' + page.name} onClick={() => openInNewTab(boxedPage(page.html), 'text/html')}>Open</button>
                      {props.onRenamePage !== undefined && (
                        <button type="button" className="secondary" aria-label={'Rename ' + page.name} onClick={() => setRenaming({ id: page.id, name: page.name })}>Rename</button>
                      )}
                      {props.onDeletePage !== undefined && (
                        <button type="button" className="secondary" aria-label={'Delete ' + page.name} onClick={() => remove(page)}>Delete</button>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  )
}
