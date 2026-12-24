# exercise PlanUpdateAsk.tsx

**File:** `src/exercise/PlanUpdateAsk.tsx`
**Tests:** `tests/exercise-PlanUpdateAsk.test.tsx`
**Depends on:** `src/exercise/planUpdate.ts`, `src/shared/askClaude.ts`

## Purpose
The asking half of "Update with an AI": the person writes what should change, or presses a ready-made request,
sends the prompt (copy, Claude or Gemini), and pastes or receives the AI's answer.

## Interface
```ts
import type { JSX } from 'react'

export const UPDATE_CAUTION = 'An AI can make mistakes, and this app gives no medical advice. Check every change before you save it.'
export const NEED_REQUEST = 'Write what should change, or press a ready-made request.'
export const NEED_ANSWER = "Paste the AI's answer first."
export const COPIED = 'Prompt copied. Paste it into any AI, then paste its answer below.'
export const COPY_FAILED = 'Copying did not work. Open "The prompt", select it and copy it.'
export const NO_KEY = 'With your own Gemini key in Settings, you can send it to Gemini here too.'
export const ASKING = 'Asking Gemini…'

export interface PlanUpdateAskProps {
  /** The prompt for what the person wrote (`updatePrompt` with the plan filled in). */
  prompt: (request: string) => string
  /** Sends a prompt to Gemini and gives its answer; null when there is no Gemini key. */
  askGemini: ((prompt: string) => Promise<string>) | null
  /** Called with an answer and where it came from (`Gemini's answer` or `the answer you pasted`). Gives a message to show when it could not be read, or null when it was. */
  onAnswer: (answer: string, source: string) => string | null
}

export function PlanUpdateAsk(props: PlanUpdateAskProps): JSX.Element
```

## Rules
- **caution**: a `<p className="hint">` reading `UPDATE_CAUTION` comes first.
- **ready-requests**: a `<fieldset>` with `<legend>Ready-made requests</legend>` holds one `<button type="button" className="secondary">` per entry of `READY_REQUESTS` (from `./planUpdate.ts`), in order, reading its `label`. Pressing one sets the request box to `addRequest(request, entry.text)`.
- **request**: `<label htmlFor="plan-update-request">What should change?</label>` and a `<textarea id="plan-update-request" rows={3}>`, starting empty. No `required` attribute.
- **preview**: a `<details>` with `<summary>The prompt</summary>` and a `<pre>` holding `props.prompt(request)`, worked out on every render from the box as typed.
- **copy**: a `<button type="button">` reading `Copy the prompt`. Checks run in this order:
  1. When the request is blank after trimming, it shows `NEED_REQUEST` as a status and copies nothing.
  2. Otherwise it calls `navigator.clipboard.writeText(prompt)`. When that works, it shows `COPIED` as a status.
  3. When there is no `navigator.clipboard`, or the write fails, it shows `COPY_FAILED` as a status.
- **claude**: an `<a href={claudeUrl(prompt)} target="_blank" rel="noreferrer">` reading `Open in Claude`, using `claudeUrl` from `../shared/askClaude.ts`. It is always shown.
- **gemini**: when `askGemini` is not null, a `<button type="button">` reading `Send to Gemini`, disabled while waiting. Checks run in this order:
  1. When the request is blank after trimming, it shows `NEED_REQUEST` as a status and sends nothing.
  2. Otherwise it shows `ASKING` as a status and calls `askGemini(prompt)`.
  3. On an answer, it calls `props.onAnswer(answer, "Gemini's answer")`. When that gives null, the message is cleared. When it gives a message, that message shows as an alert.
  4. On a failure, it shows `Gemini did not answer: ` plus the error's message as an alert.
  
  No button in this file reads `Ask Gemini`.
- **no-key**: when `askGemini` is null there is no `Send to Gemini` button, and a `<p className="hint">` reads `NO_KEY`.
- **answer**: `<label htmlFor="plan-update-answer">The AI's answer</label>` and a `<textarea id="plan-update-answer" rows={4}>`, then a `<button type="button">` reading `Read the answer`.
  - When the box is blank after trimming, it shows `NEED_ANSWER` as a status.
  - Otherwise it calls `props.onAnswer(text, 'the answer you pasted')`, and a message it gives shows as an alert.
- **messages**: one message at a time. A failure is a `<p role="alert" className="message">` and anything else is a `<p role="status">`. With no message, neither element is rendered.
- **ids**: the only ids are `plan-update-request` and `plan-update-answer`. No label reads `Day`, `Exercise`, `New plan` or `What would you like?`.

## Shape
```tsx
<div className="plan-update-ask">
  <p className="hint">{UPDATE_CAUTION}</p>
  <fieldset>
    <legend>Ready-made requests</legend>
    <div className="choices">{/* one secondary button per READY_REQUESTS entry */}</div>
  </fieldset>
  <div className="field">
    <label htmlFor="plan-update-request">What should change?</label>
    <textarea id="plan-update-request" rows={3} />
  </div>
  <details><summary>The prompt</summary><pre>{prompt}</pre></details>
  <div className="choices">
    <button type="button">Copy the prompt</button>
    <a href={claudeUrl(prompt)} target="_blank" rel="noreferrer">Open in Claude</a>
    {/* Send to Gemini, only when askGemini is not null */}
  </div>
  {/* <p className="hint">{NO_KEY}</p>, only when askGemini is null */}
  <div className="field">
    <label htmlFor="plan-update-answer">The AI's answer</label>
    <textarea id="plan-update-answer" rows={4} />
  </div>
  <button type="button">Read the answer</button>
  {/* the one message: role="alert" for a failure, role="status" otherwise, or nothing */}
</div>
```

## Out of scope
Reading or checking the answer (the `onAnswer` handler does that), the day-by-day review and saving. Moving the
clipboard copying shared with other screens into `src/shared/` is a separate task.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState } from 'react'
import type { JSX } from 'react'
import { READY_REQUESTS, addRequest } from './planUpdate.ts'
import { claudeUrl } from '../shared/askClaude.ts'

export const UPDATE_CAUTION = 'An AI can make mistakes, and this app gives no medical advice. Check every change before you save it.'
export const NEED_REQUEST = 'Write what should change, or press a ready-made request.'
export const NEED_ANSWER = "Paste the AI's answer first."
export const COPIED = 'Prompt copied. Paste it into any AI, then paste its answer below.'
export const COPY_FAILED = 'Copying did not work. Open "The prompt", select it and copy it.'
export const NO_KEY = 'With your own Gemini key in Settings, you can send it to Gemini here too.'
export const ASKING = 'Asking Gemini…'

export interface PlanUpdateAskProps {
  /** The prompt for what the person wrote (`updatePrompt` with the plan filled in). */
  prompt: (request: string) => string
  /** Sends a prompt to Gemini and gives its answer; null when there is no Gemini key. */
  askGemini: ((prompt: string) => Promise<string>) | null
  /** Called with an answer and where it came from (`Gemini's answer` or `the answer you pasted`). Gives a message to show when it could not be read, or null when it was. */
  onAnswer: (answer: string, source: string) => string | null
}

interface Message {
  text: string
  failure: boolean
}

export function PlanUpdateAsk(props: PlanUpdateAskProps): JSX.Element {
  const { askGemini, onAnswer } = props
  const [request, setRequest] = useState('')
  const [answer, setAnswer] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const prompt = props.prompt(request)

  const status = (text: string) => setMessage({ text, failure: false })
  const alert = (text: string) => setMessage({ text, failure: true })
  const answered = (problem: string | null) => setMessage(problem === null ? null : { text: problem, failure: true })

  const copy = () => {
    if (request.trim() === '') return status(NEED_REQUEST)
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) return status(COPY_FAILED)
    clipboard.writeText(prompt).then(() => status(COPIED), () => status(COPY_FAILED))
  }

  const send = () => {
    if (askGemini === null) return
    if (request.trim() === '') return status(NEED_REQUEST)
    status(ASKING)
    setWaiting(true)
    askGemini(prompt).then(
      (reply) => { setWaiting(false); answered(onAnswer(reply, "Gemini's answer")) },
      (error: unknown) => { setWaiting(false); alert('Gemini did not answer: ' + (error instanceof Error ? error.message : String(error))) },
    )
  }

  const read = () => {
    if (answer.trim() === '') return status(NEED_ANSWER)
    answered(onAnswer(answer, 'the answer you pasted'))
  }

  return (
    <div className="plan-update-ask">
      <p className="hint">{UPDATE_CAUTION}</p>
      <fieldset>
        <legend>Ready-made requests</legend>
        <div className="choices">
          {READY_REQUESTS.map((entry) => (
            <button key={entry.label} type="button" className="secondary" onClick={() => setRequest(addRequest(request, entry.text))}>
              {entry.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="plan-update-request">What should change?</label>
        <textarea id="plan-update-request" rows={3} value={request} onChange={(e) => setRequest(e.target.value)} />
      </div>
      <details><summary>The prompt</summary><pre>{prompt}</pre></details>
      <div className="choices">
        <button type="button" onClick={copy}>Copy the prompt</button>
        <a href={claudeUrl(prompt)} target="_blank" rel="noreferrer">Open in Claude</a>
        {askGemini !== null && <button type="button" onClick={send} disabled={waiting}>Send to Gemini</button>}
      </div>
      {askGemini === null && <p className="hint">{NO_KEY}</p>}
      <div className="field">
        <label htmlFor="plan-update-answer">The AI's answer</label>
        <textarea id="plan-update-answer" rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </div>
      <button type="button" onClick={read}>Read the answer</button>
      {message !== null && (message.failure
        ? <p role="alert" className="message">{message.text}</p>
        : <p role="status">{message.text}</p>)}
    </div>
  )
}
```
