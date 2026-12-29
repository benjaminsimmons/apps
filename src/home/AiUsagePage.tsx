import { useState, type JSX } from 'react'
import { aiTotals, clearAiLog, costOf, PRICE_IN, PRICE_OUT, readAiLog, AI_LOG_MAX, type AiCall, type LogStore } from '../shared/aiLog.ts'
import { whenText } from '../shared/version.ts'

export interface AiUsagePageProps {
  /** Where the log is kept: this browser's localStorage. */
  store: LogStore
  logKey: string
}

const APP_NAMES: Record<string, string> = { planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner' }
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
