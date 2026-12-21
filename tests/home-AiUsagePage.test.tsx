// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { AiUsagePage } from '../src/home/AiUsagePage.tsx'
import { readAiLog, type AiCall, type LogStore } from '../src/shared/aiLog.ts'
import { whenText } from '../src/shared/version.ts'

const KEY = 'apps:ai-log'
function store(calls: AiCall[]): LogStore {
  const items = new Map<string, string>([[KEY, JSON.stringify(calls)]])
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => { items.set(k, v) }, removeItem: (k) => { items.delete(k) } }
}
const call = (extra: Partial<AiCall>): AiCall => ({ at: '2026-12-22T01:02:03.000Z', app: 'planner', model: 'gemini-3.5-flash-lite', sent: 'Plan my day', received: 'Hello',
  status: 200, inputTokens: 1200, outputTokens: 300, ...extra })

describe('AiUsagePage', () => {
  it('heading', () => {
    render(<AiUsagePage store={store([])} logKey={KEY} />)
    expect(screen.getByRole('heading', { level: 1, name: 'AI usage' }).id).toBe('view-title')
    expect(screen.getByText(/^Every request the apps sent to Gemini/).textContent).toBe('Every request the apps sent to Gemini with your key, and what came back, newest first. It is kept only in this browser, for the last 200 requests, and is never sent anywhere.')
    expect(screen.getByRole('link', { name: 'Back to all apps' }).getAttribute('href')).toBe('#/')
    expect(screen.getByText('No requests to Gemini yet.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear the log' })).toBeNull()
  })
  it('totals', () => {
    render(<AiUsagePage store={store([call({}), call({ app: 'menu', status: 403, received: 'Not allowed', inputTokens: null, outputTokens: null }), call({ inputTokens: 1_000_000, outputTokens: 500_000 })])} logKey={KEY} />)
    expect(screen.getByText(/^3 requests:/).textContent).toBe('3 requests: 1,001,200 tokens sent and 500,300 tokens received, about US$0.3002.')
    expect(screen.getByText(/^Costs are estimates/).textContent).toBe("Costs are estimates at US$0.10 for each million tokens sent and US$0.40 for each million received, Google's paid prices. Within Google's free allowance you pay nothing.")
  })
  it('calls', async () => {
    const { container } = render(<AiUsagePage store={store([call({}), call({ app: 'menu', status: 403, received: 'Not allowed', inputTokens: null, outputTokens: null }), call({ app: 'trip', status: 0, received: 'Could not reach Gemini.', inputTokens: null, outputTokens: null })])} logKey={KEY} />)
    const items = Array.from(container.querySelectorAll('ol.ai-log > li > details > summary')).map((s) => s.textContent)
    const when = whenText('2026-12-22T01:02:03.000Z')
    expect(items).toEqual([
      when + ' · Planner · 1,200 sent, 300 received · US$0.0002 · answered',
      when + ' · Menu planner · no token count · US$0.0000 · refused (403)',
      when + ' · Trip planner · no token count · US$0.0000 · not reached',
    ])
    const first = container.querySelector('ol.ai-log > li > details')!
    expect(Array.from(first.querySelectorAll('h3')).map((h) => h.textContent)).toEqual(['Sent', 'Received'])
    expect(Array.from(first.querySelectorAll('pre')).map((p) => p.textContent)).toEqual(['Plan my day', 'Hello'])
    expect(first.textContent).toContain('Model: gemini-3.5-flash-lite')
  })
  it('clear', async () => {
    const s = store([call({})])
    render(<AiUsagePage store={s} logKey={KEY} />)
    await userEvent.click(screen.getByRole('button', { name: 'Clear the log' }))
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(readAiLog(s, KEY)).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Clear the log' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, clear the log' }))
    expect(readAiLog(s, KEY)).toEqual([])
    expect(screen.getByRole('status').textContent).toBe('The log is cleared.')
    expect(screen.getByText('No requests to Gemini yet.')).toBeTruthy()
  })
})
