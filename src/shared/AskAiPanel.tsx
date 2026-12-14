import { useState } from 'react'
import type { JSX } from 'react'
import { AI_TASKS, AI_TASK_LABELS, buildPrompt, type AiTask } from './aiPrompt.ts'
import { claudeUrl } from './askClaude.ts'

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
}

export const IMPROVE_START = 'Rewrite this request to an AI so it is clear and specific. Keep its meaning. Reply with only the rewritten request.\n'

export function AskAiPanel(props: AskAiPanelProps): JSX.Element {
  const [task, setTask] = useState<AiTask>(props.task)
  const [request, setRequest] = useState('')
  const [context, setContext] = useState<Record<string, boolean>>(
    Object.fromEntries(props.context.map((part) => [part.label, true]))
  )
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<string | null>(null)

  const callGemini = (text: string, done: (reply: string) => void) => {
    if (props.askGemini === undefined) return
    setBusy(true)
    setResult({ text: 'Asking Gemini…', failed: false })
    props.askGemini(text).then(
      (reply) => { setBusy(false); done(reply) },
      (error: unknown) => { setBusy(false); setResult({ text: 'Gemini did not answer: ' + (error instanceof Error ? error.message : String(error)), failed: true }) },
    )
  }
  const ask = () => callGemini(prompt, (reply) => { setAnswer(reply); setResult({ text: 'Gemini answered.', failed: false }) })
  const improve = () => callGemini(IMPROVE_START + request.trim(), (reply) => { setRequest(reply.trim()); setResult({ text: 'Wording improved. Check it before you send it.', failed: false }) })

  const prompt = buildPrompt({
    appName: props.appName,
    task,
    request,
    schemaUrl: props.schemaUrl,
    context: props.context.filter((part) => context[part.label]),
  })

  return (
    <section aria-labelledby="ask-ai-title">
      <h2 id="ask-ai-title">Ask an AI</h2>
      
      <fieldset>
        <legend>What should it do?</legend>
        {AI_TASKS.map((t) => (
          <label key={t}>
            <input
              type="radio"
              name="ask-ai-task"
              checked={task === t}
              onChange={() => setTask(t)}
            />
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

      <details>
        <summary>The prompt</summary>
        <pre>{prompt}</pre>
      </details>

      <p role="status">{result?.text || ''}</p>
      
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
          <button 
            type="button" 
            disabled={!request.trim() || busy} 
            onClick={improve}
          >
            Improve my wording with Gemini
          </button>
          
          <button 
            type="button" 
            disabled={busy} 
            onClick={ask}
          >
            Ask Gemini here
          </button>
        </>
      )}

      {result?.failed && (
        <p role="alert" className="message">{result.text}</p>
      )}
      
      {answer !== null && <pre className="ai-answer">{answer}</pre>}
    </section>
  )
}
