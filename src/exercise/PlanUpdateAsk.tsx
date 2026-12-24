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
