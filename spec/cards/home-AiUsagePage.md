# home AiUsagePage.tsx

**File:** `src/home/AiUsagePage.tsx`
**Tests:** `tests/home-AiUsagePage.test.tsx`
**Depends on:** `src/shared/aiLog.ts`, `src/shared/version.ts`

## Purpose
The AI usage page (`#/ai-usage`), for every app ("Apps: an AI usage log of what was sent to and received from Gemini, with token counts and cost estimates"):
lists each Gemini request this browser made, newest first, with totals, and can clear the log.

## Interface
```ts
import type { LogStore } from '../shared/aiLog.ts'
export interface AiUsagePageProps { store: LogStore; logKey: string }
export function AiUsagePage(props: AiUsagePageProps): JSX.Element
```

## Rules
- **heading**: the same top bar and `<main id="main" className="page" tabIndex={-1}>` as the What changed page; `<h1 id="view-title">` `AI usage`; the intro (the test holds it) saying the log is kept only in this browser for the last `AI_LOG_MAX` requests and never sent; a `Back to all apps` link to `#/`. With no entries, `No requests to Gemini yet.` and no Clear button.
- **totals**: `3 requests: 1,001,200 tokens sent and 500,300 tokens received, about US$0.3002.` (`1 request:` for one; numbers in `en-AU` form; cost to 4 places), then a hint giving the prices per million tokens from `PRICE_IN` and `PRICE_OUT` and saying the free allowance costs nothing.
- **calls**: an `<ol className="ai-log">`, one `<li><details>` per entry; its `<summary>` is the time (`whenText`), the app's name (`Planner`, `Trip planner`, `Menu planner`, `Exercise planner`, or the id), `1,200 sent, 300 received` or `no token count`, the cost, and `answered` (200), `not reached` (0) or `refused (403)`, joined with ` · `. Inside: `Model: ` and the model, then `<h3>` `Sent` with a `<pre>` of what was sent, `<h3>` `Received` with a `<pre>` of the answer.
- **clear**: `Clear the log` asks first, with `Yes, clear the log` (`danger`) and `Keep it`; yes clears the log in the store, shows `<p role="status">` `The log is cleared.` and the empty text.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import { aiTotals, clearAiLog, costOf, PRICE_IN, PRICE_OUT, readAiLog, AI_LOG_MAX, type AiCall, type LogStore } from '../shared/aiLog.ts'
import { whenText } from '../shared/version.ts'

export interface AiUsagePageProps {
  /** Where the log is kept: this browser's localStorage. */
  store: LogStore
  logKey: string
}

const APP_NAMES: Record<string, string> = { planner: 'Planner', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner' }
const number = (n: number) => n.toLocaleString('en-AU')
const dollars = (n: number) => 'US$' + n.toFixed(4)
const price = (n: number) => 'US$' + n.toFixed(2)

function summary(call: AiCall): string {
  const tokens = call.inputTokens === null && call.outputTokens === null
    ? 'no token count'
    : number(call.inputTokens ?? 0) + ' sent, ' + number(call.outputTokens ?? 0) + ' received'
  const result = call.status === 200 ? 'answered' : call.status === 0 ? 'not reached' : 'refused (' + call.status + ')'
  return [whenText(call.at), APP_NAMES[call.app] ?? call.app, tokens, dollars(costOf(call)), result].join(' · ')
}

/** "Apps: an AI usage log": every Gemini request this browser made, with token counts, estimated costs and totals. */
export function AiUsagePage(props: AiUsagePageProps): JSX.Element {
  const [calls, setCalls] = useState(() => readAiLog(props.store, props.logKey))
  const [asking, setAsking] = useState(false)
  const [status, setStatus] = useState('')
  const totals = aiTotals(calls)
  const clear = () => {
    clearAiLog(props.store, props.logKey)
    setCalls([])
    setAsking(false)
    setStatus('The log is cleared.')
  }
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">AI usage</h1>
          <p>{'Every request the apps sent to Gemini with your key, and what came back, newest first. It is kept only in this browser, for the last ' + AI_LOG_MAX + ' requests, and is never sent anywhere.'}</p>
          <p><a href="#/">Back to all apps</a></p>
          {status !== '' && <p role="status">{status}</p>}
          {calls.length === 0 ? <p>No requests to Gemini yet.</p> : (
            <>
              <p>{number(totals.calls) + (totals.calls === 1 ? ' request: ' : ' requests: ') + number(totals.inputTokens) + ' tokens sent and ' + number(totals.outputTokens) + ' tokens received, about ' + dollars(totals.cost) + '.'}</p>
              <p className="hint">{'Costs are estimates at ' + price(PRICE_IN) + ' for each million tokens sent and ' + price(PRICE_OUT) + " for each million received, Google's paid prices. Within Google's free allowance you pay nothing."}</p>
              <ol className="ai-log">
                {calls.map((call, index) => (
                  <li key={index}>
                    <details>
                      <summary>{summary(call)}</summary>
                      <p>{'Model: ' + call.model}</p>
                      <h3>Sent</h3>
                      <pre>{call.sent}</pre>
                      <h3>Received</h3>
                      <pre>{call.received}</pre>
                    </details>
                  </li>
                ))}
              </ol>
              {asking ? (
                <p>
                  {'Clear every request from the log? '}
                  <button type="button" className="danger" onClick={clear}>Yes, clear the log</button>{' '}
                  <button type="button" className="secondary" onClick={() => setAsking(false)}>Keep it</button>
                </p>
              ) : (
                <button type="button" className="secondary" onClick={() => { setStatus(''); setAsking(true) }}>Clear the log</button>
              )}
            </>
          )}
        </section>
      </main>
    </>
  )
}
```
