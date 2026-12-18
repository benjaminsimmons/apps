# shared AskAiPanel.tsx

**File:** `src/shared/AskAiPanel.tsx`
**Tests:** `tests/shared-AskAiPanel.test.tsx`
**Depends on:** `src/shared/aiPrompt.ts`, `src/shared/askClaude.ts`, `src/shared/aiAnswer.ts`, `src/shared/savedPages.ts`, `src/shared/answerPick.ts`, `src/shared/download.ts`, `src/shared/dates.ts`

## Purpose
The "Ask an AI" panel each app shows: the person picks a task, types what they want, ticks what context to share,
sees the whole prompt before it leaves, and then copies it, opens it in Claude, or asks Gemini here
(#321 (Apps: write and improve prompts for other AI, with the app's own context)).
Gemini's answer is never shown as raw text on the page ("Apps: the Ask an AI panel opens Gemini's answer in a new page, as a file or a checked web page, not as text on the page"):
a file can be downloaded or applied with Undo, a web page opens boxed in, in a new tab, and can be kept, and plain words open in a new tab.
Kept pages are listed under "Saved pages", to open, rename or delete.

## Interface
```ts
import type { JSX } from 'react'
import type { AiTask } from './aiPrompt.ts'
import type { SavedPage } from './savedPages.ts'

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

export const IMPROVE_START: string
export const APPLY_FAILED: string

export function AskAiPanel(props: AskAiPanelProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="ask-ai-title">` with `<h2 id="ask-ai-title">` reading `Ask an AI`.
- **task**: a `<fieldset>` with `<legend>` reading `What should it do?` and one `<input type="radio" name="ask-ai-task">` per task in `AI_TASKS` order, each inside a `<label>` with its `AI_TASK_LABELS` text. `props.task` is checked first.
- **request**: a visible `<label htmlFor="ask-ai-request">` reading `What do you want?` and `<textarea id="ask-ai-request" rows={3}>`, empty at first.
- **context**: when `props.context` is not empty, a `<fieldset>` with `<legend>` reading `What it may see` and one `<input type="checkbox">` per part inside a `<label>` with the part's label, all ticked at first. When it is empty, no fieldset.
- **preview**: a `<details>` with `<summary>` reading `The prompt`, holding a `<pre>` with exactly `buildPrompt({ appName, task, request, schemaUrl, context })`, where `task` is the picked task, `request` the box's text, and `context` only the ticked parts. It is the only `<pre>` in the panel.
- **copy**: a `type="button"` button `Copy prompt` calls `navigator.clipboard.writeText(prompt)` and then the result line reads `Prompt copied. Paste it into any AI.`, or `Copying did not work. Select the prompt and copy it.` when that rejects or `navigator.clipboard` is missing.
- **claude**: a link `Open in Claude` with `href` `claudeUrl(prompt)`, `target="_blank"` and `rel="noreferrer"`.
- **improve**: when `askGemini` is given, a `type="button"` button `Improve my wording with Gemini`, disabled while the request box is blank or a Gemini call is running. It sends `IMPROVE_START + request.trim()` and puts the answer, trimmed, in the request box; the result line reads `Wording improved. Check it before you send it.`
- **ask**: when `askGemini` is given, a `type="button"` button `Ask Gemini here`, disabled while a Gemini call is running. It sends the prompt, and the reply is read with `readAnswer(task, reply, isFile)` from `./aiAnswer.ts`, where `task` is the task picked when it was sent.
  An `unreadable` answer puts its message in the result line as a failure. When it has `text`, that text becomes a `words` answer, so only `Open Gemini's answer` shows and what Gemini said is never lost ("Apps: Ask an AI keeps Gemini's answer when Change my data gets back words, not a file"); without `text` no answer buttons show. Any other answer replaces the earlier one, and the result line reads `Gemini answered.`
- **unreadable-opens**: in `ask`, the `unreadable` branch is exactly the three lines in the Shape: its first line is `setAnswer(read.text === undefined ? null : { kind: 'words', text: read.text })`. Never `setAnswer(read)` (an `unreadable` answer shows no button) and never `setAnswer(null)` alone.
- **schema-for-every-ai**: the panel reads the schema once when it opens, with the `useEffect` in the Shape, and keeps it as `schemaText`; the preview, `Copy prompt` and `Open in Claude` all use `buildPrompt({ ...input, schemaText })`, so every AI gets the format itself ("Apps: Ask an AI gives Gemini the file format itself, not only its web address"; Ben, 2026-12-18: supply the schema for all AI). `Ask Gemini here` reads it again with `loadSchema(props.schemaUrl)` before sending, so it never goes without it. `Improve my wording with Gemini` sends no schema. `loadSchema(url)` is exported and written exactly as in the Shape, as an `async function` with one `try`/`catch` and `await`, never a `.then` chain: `await fetch(url)`, then the text made compact with `JSON.stringify(JSON.parse(await response.text()))`; it gives `''` when the fetch fails, the answer is not ok, or the text is not JSON, so the prompt then has the address alone.
- **schema-state**: straight after `const [renaming, setRenaming] = useState...` come exactly these lines, never inside a branch or callback:
  `const [schemaText, setSchemaText] = useState('')`, then the `useEffect` that calls `loadSchema(props.schemaUrl)` and sets it, with `let live = true` and a cleanup `return () => { live = false }`, depending on `[props.schemaUrl]`. `useEffect` comes from `import { useEffect, useState } from 'react'`. Then `const input = { ... }` and `const prompt = buildPrompt({ ...input, schemaText })`, never `buildPrompt(input)`.
- **no-data-ticked**: when the picked task is `change-data`, `props.context` is not empty and none of its boxes is ticked, `<p className="hint">` reading `Gemini can only change what it can see. Tick at least one box under What it may see.` follows the `What it may see` fieldset. Otherwise there is no such line.
- **no-raw-answer**: Gemini's reply is never put on the page as text: no `<pre>` holds it, and there is no `ai-answer` class.
- **file**: for a `file` answer, a `type="button"` button `Download Gemini's file` saves the text with `downloadText(document, answerFileName(appName, today), text, 'application/json')`.
  When `onApply` is given, a `type="button"` button `Apply Gemini's changes` calls `onApply(text)` once: a number `n` makes the result line read `Applied Gemini's changes: n item changed.` (`items` when `n` is not 1)
  and the button gives way to a `type="button"` button `Undo` (when `onUndo` is given); null makes the result line read `APPLY_FAILED` as a failure. `Undo` calls `onUndo()`; when it gives true the result line reads `Gemini's changes were undone.`
  and neither button shows again until a new answer. A new answer shows `Apply Gemini's changes` again.
- **pick-changes**: when `current` and `onApply` are given, a `file` answer shows, after the result line and before the file's buttons, `<fieldset className="ai-changes">` with `<legend>` `Gemini's changes` and one tick box per entry of `answerChanges(props.current, answer.text)`, labelled with its label and ` (new)` or ` (changed)`, all ticked when the answer arrives ("Apps: Ask an AI shows each of Gemini's changes so you pick which to apply"). With no entries it holds `<p className="hint">Gemini's file changes nothing.</p>`. `Apply Gemini's changes` then calls `onApply(pickAnswer(text, picked))`, the ticked keys only, and is disabled while none is ticked. The tick boxes go once applied. Without `current`, Apply sends the whole text as before. The `picked` state is the one `useState<string[]>([])` straight after the `useEffect`, set in `ask` only by the one line `if (read.kind === 'file') setPicked(...)` after `setAnswer(read)`, exactly as in the Shape.
- **page**: for a `page` answer, a `type="button"` button `Open Gemini's page` opens `boxedPage(html)` (type `text/html`) in a new tab. When `onSavePage` is given, a `type="button"` button `Save this page`
  shows a small form: `<label htmlFor="ask-ai-page-name">Page name</label>`, `<input id="ask-ai-page-name">` filled with `pageName(request)` from `./savedPages.ts`, a submit button `Save page` and a `type="button"` button `Cancel`.
  Saving calls `onSavePage(name, html)`; when that gives true the form closes and the result line reads `Page saved.`
- **words**: for a `words` answer, a `type="button"` button `Open Gemini's answer` opens the text (type `text/plain;charset=utf-8`) in a new tab.
- **new-tab**: opening in a new tab is exactly `openInNewTab` in the Shape: a Blob URL from `URL.createObjectURL`, `window.open(url, '_blank')`, and `URL.revokeObjectURL(url)` a minute later.
- **saved**: when `onSavePage` is given, the panel ends with `<section aria-labelledby="saved-pages-title">` holding `<h3 id="saved-pages-title">Saved pages</h3>`, then either `<p className="empty">No saved pages yet.</p>`
  or `<ul className="saved-pages">` with one `<li>` per page in `livePages(pages)`: `<span className="name">` with its name, `<span className="facts">` reading `Saved ` and its `savedOn`,
  and `type="button"` buttons `Open`, `Rename` and `Delete`, labelled `Open <name>`, `Rename <name>` and `Delete <name>` with `aria-label`. `Open` opens `boxedPage(html)` in a new tab.
  `Rename` (when `onRenamePage` is given) swaps the row's buttons for a form: `<label htmlFor={'rename-' + id}>New name</label>`, an input with that id filled with the name, a submit button `Save name` and a `type="button"` button `Cancel`; saving calls `onRenamePage(id, name)` and closes the form when that gives true.
  `Delete` (when `onDeletePage` is given) asks `window.confirm('Delete the page "<name>"?')` and calls `onDeletePage(id)` when it gives true.
- **working**: while a Gemini call runs, the result line reads `Asking Gemini…`.
- **failed**: when a Gemini call rejects, the result line reads `Gemini did not answer: ` + the error's message as a failure; the request box and any earlier answer are left as they were.
- **one-status**: there is one result line after the buttons: `<p role="alert" className="message">` when it is a failure, otherwise `<p role="status">` (empty at first). Each new result replaces the last.
- **constants**: `IMPROVE_START` is `'Rewrite this request to an AI so it is clear and specific. Keep its meaning. Reply with only the rewritten request.\n'` and `APPLY_FAILED` is `"Gemini's changes could not be applied."`.

## Shape
The whole file, exactly:
```tsx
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
    <section aria-labelledby="ask-ai-title">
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
```

## No effects
Never use `useEffect`. Work the prompt and the live pages out during render; set state only in event handlers and in the `.then` of a Gemini call. Lint refuses `setState` inside an effect.

## Out of scope
Gathering the context, calling Gemini (the app passes `askGemini`), applying a file and keeping pages (the app's actions), checking the answer (`./aiAnswer.ts`).
