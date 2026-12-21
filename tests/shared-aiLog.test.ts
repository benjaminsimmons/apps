import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { AI_LOG_MAX, aiTotals, clearAiLog, loggingFetch, readAiLog, costOf } from '../src/shared/aiLog.ts'

class Memory {
  items = new Map<string, string>()
  getItem(k: string) { return this.items.get(k) ?? null }
  setItem(k: string, v: string) { this.items.set(k, v) }
  removeItem(k: string) { this.items.delete(k) }
}
const KEY = 'apps:ai-log'
const NOW = new Date('2026-12-22T01:02:03.000Z')
const gemini = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
const reply = (status: number, body: unknown): FetchLike => async () => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) })
const good = { candidates: [{ content: { parts: [{ text: 'Hel' }, { text: 'lo' }] } }], usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 300, totalTokenCount: 1500 } }
const ask = (prompt: string) => ({ method: 'POST', headers: {}, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) })

describe('aiLog', () => {
  it('logs a Gemini call: what was sent, what came back, the tokens, and the reply still reads as before', async () => {
    const store = new Memory()
    const f = loggingFetch(reply(200, good), store, KEY, () => NOW, () => 'planner')
    const r = await f(gemini, ask('Plan my day'))
    expect(await r.json()).toEqual(good)
    expect(await r.json()).toEqual(good)
    expect(readAiLog(store, KEY)).toEqual([{ at: NOW.toISOString(), app: 'planner', model: 'gemini-3.5-flash-lite', sent: 'Plan my day', received: 'Hello', status: 200, inputTokens: 1200, outputTokens: 300 }])
  })
  it('leaves every other address alone and unlogged', async () => {
    const store = new Memory()
    let calls = 0
    const f = loggingFetch(async () => { calls++; return { ok: true, status: 200, json: async () => ({ files: [] }), text: async () => '' } }, store, KEY, () => NOW, () => 'planner')
    await f('https://www.googleapis.com/drive/v3/files', { method: 'GET' })
    expect(calls).toBe(1)
    expect(readAiLog(store, KEY)).toEqual([])
  })
  it('a refusal is logged with its status and Google\'s words, and no tokens', async () => {
    const store = new Memory()
    const f = loggingFetch(reply(403, { error: { message: 'Not allowed here' } }), store, KEY, () => NOW, () => 'menu')
    const r = await f(gemini, ask('x'))
    expect(r.status).toBe(403)
    expect(await r.json()).toEqual({ error: { message: 'Not allowed here' } })
    expect(readAiLog(store, KEY)[0]).toMatchObject({ app: 'menu', status: 403, received: 'Not allowed here', inputTokens: null, outputTokens: null })
  })
  it('no internet: the error is passed on, and the call is logged as not reached', async () => {
    const store = new Memory()
    const f = loggingFetch(async () => { throw new TypeError('Failed to fetch') }, store, KEY, () => NOW, () => 'trip')
    await expect(f(gemini, ask('x'))).rejects.toThrow('Failed to fetch')
    expect(readAiLog(store, KEY)[0]).toMatchObject({ status: 0, received: 'Could not reach Gemini.' })
  })
  it('keeps the newest calls only, and cuts long text', async () => {
    const store = new Memory()
    const f = loggingFetch(reply(200, good), store, KEY, () => NOW, () => 'planner')
    for (let i = 0; i < AI_LOG_MAX + 3; i++) await f(gemini, ask('call ' + i + ' ' + 'x'.repeat(i === AI_LOG_MAX + 2 ? 5000 : 0)))
    const log = readAiLog(store, KEY)
    expect(AI_LOG_MAX).toBe(200)
    expect(log).toHaveLength(AI_LOG_MAX)
    expect(log[0].sent.startsWith('call ' + (AI_LOG_MAX + 2))).toBe(true)
    expect(log[0].sent).toHaveLength(4000)
    expect(log.at(-1)?.sent).toBe('call 3 ')
  })
  it('a broken or missing log reads as empty, and a full browser never breaks the call', async () => {
    const store = new Memory()
    store.setItem(KEY, 'not json')
    expect(readAiLog(store, KEY)).toEqual([])
    store.setItem(KEY, JSON.stringify([{ at: 1 }, { at: 'x', app: 'a', model: 'm', sent: 's', received: 'r', status: 200, inputTokens: 1, outputTokens: 2 }]))
    expect(readAiLog(store, KEY)).toHaveLength(1)
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') }, removeItem: () => undefined }
    const r = await loggingFetch(reply(200, good), full, KEY, () => NOW, () => 'planner')(gemini, ask('x'))
    expect(r.ok).toBe(true)
    clearAiLog(store, KEY)
    expect(readAiLog(store, KEY)).toEqual([])
  })
  it('totals and cost: an estimate from a price per million tokens', () => {
    const calls = [
      { at: 'a', app: 'planner', model: 'm', sent: '', received: '', status: 200, inputTokens: 1_000_000, outputTokens: 500_000 },
      { at: 'b', app: 'menu', model: 'm', sent: '', received: '', status: 403, inputTokens: null, outputTokens: null },
    ]
    expect(costOf(calls[0])).toBeCloseTo(0.1 + 0.2)
    expect(costOf(calls[1])).toBe(0)
    expect(aiTotals(calls)).toEqual({ calls: 2, inputTokens: 1_000_000, outputTokens: 500_000, cost: costOf(calls[0]) })
  })
})
