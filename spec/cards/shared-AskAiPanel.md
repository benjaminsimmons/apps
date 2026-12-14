# shared AskAiPanel.tsx

**File:** `src/shared/AskAiPanel.tsx`
**Tests:** `tests/shared-AskAiPanel.test.tsx`
**Depends on:** `src/shared/aiPrompt.ts`, `src/shared/askClaude.ts`

## Purpose
The "Ask an AI" panel each app shows: the person picks a task, types what they want, ticks what context to share,
sees the whole prompt before it leaves, and then copies it, opens it in Claude, or asks Gemini here
(#321 (Apps: write and improve prompts for other AI, with the app's own context)).

## Interface
```ts
import type { JSX } from 'react'
import type { AiTask } from './aiPrompt.ts'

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

export function AskAiPanel(props: AskAiPanelProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="ask-ai-title">` with `<h2 id="ask-ai-title">` reading `Ask an AI`.
- **task**: a `<fieldset>` with `<legend>` reading `What should it do?` and one `<input type="radio" name="ask-ai-task">` per task in `AI_TASKS` order, each inside a `<label>` with its `AI_TASK_LABELS` text. `props.task` is checked first.
- **request**: a visible `<label htmlFor="ask-ai-request">` reading `What do you want?` and `<textarea id="ask-ai-request" rows={3}>`, empty at first.
- **context**: when `props.context` is not empty, a `<fieldset>` with `<legend>` reading `What it may see` and one `<input type="checkbox">` per part inside a `<label>` with the part's label, all ticked at first. When it is empty, no fieldset.
- **preview**: a `<details>` with `<summary>` reading `The prompt`, holding a `<pre>` with exactly `buildPrompt({ appName, task, request, schemaUrl, context })`, where `task` is the picked task, `request` the box's text, and `context` only the ticked parts. It updates as the person types or ticks.
- **copy**: a `type="button"` button `Copy prompt` calls `navigator.clipboard.writeText(prompt)` and then the result line reads `Prompt copied. Paste it into any AI.`, or `Copying did not work. Select the prompt and copy it.` when that rejects or `navigator.clipboard` is missing.
- **claude**: a link `Open in Claude` with `href` `claudeUrl(prompt)`, `target="_blank"` and `rel="noreferrer"`.
- **improve**: when `askGemini` is given, a `type="button"` button `Improve my wording with Gemini`. It is disabled while the request box is blank or a Gemini call is running. Pressing it sends `IMPROVE_START + request.trim()` (exported, `'Rewrite this request to an AI so it is clear and specific. Keep its meaning. Reply with only the rewritten request.\n'`) and puts the answer, trimmed, in the request box; the result line reads `Wording improved. Check it before you send it.`
- **ask**: when `askGemini` is given, a `type="button"` button `Ask Gemini here`, disabled while a Gemini call is running. It sends the prompt and shows the answer in a `<pre className="ai-answer">` under the result line, and the result line reads `Gemini answered.`
- **working**: while a Gemini call runs, the result line reads `Asking Gemini…`.
- **failed**: when a Gemini call rejects, the result line reads `Gemini did not answer: ` + the error's message, in `<p role="alert" className="message">`; the request box and any earlier answer are left as they were. Starting a call never clears the earlier answer (no `setAnswer(null)` when a call starts); only a new answer replaces it.
- **one-status**: there is one result line, a `<p role="status">` after the buttons (or the alert above when something failed); each new result replaces the last. Nothing shows at first.

## Shape
The result line is one piece of state, `{ text, failed }`, and every Gemini call goes through one helper:
```tsx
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
```
After the buttons:
```tsx
{result !== null && (result.failed
  ? <p role="alert" className="message">{result.text}</p>
  : <p role="status">{result.text}</p>)}
{answer !== null && <pre className="ai-answer">{answer}</pre>}
```

## No effects
Never use `useEffect`. Work the prompt out during render from state (`task`, `request`, the ticked set); set state only in event handlers and in the `.then` and `.catch` of a Gemini call. Lint refuses `setState` inside an effect.

## Out of scope
Gathering the context, calling Gemini (the app passes `askGemini`), importing an answer (review and choose does that).
