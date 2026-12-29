import { describe, expect, it, vi } from 'vitest'
import { GITHUB_TOKEN_REFUSED } from '../src/shared/githubFile.ts'
import { GITHUB_UNREACHABLE } from '../src/shared/githubDiff.ts'
import { EDITION } from '../src/shared/edition.ts'
import type { FetchLike } from '../src/shared/driveStore.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { CLOUD_KEY, CLOUD_READ_OK, CLOUD_UNREADABLE, CLOUD_WAIT_MS, cloudMissing, cloudStore, loadCloud, saveCloud, type CloudRead } from '../src/planner/cloudCopy.ts'
import { CLOUD_FILE, isCopyFile } from '../src/planner/agentCopies.ts'
import { DATA_FILE, loadData } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { T0, T1, sampleData, sampleTask } from './planner-fixtures.ts'

function kv() {
  const m = new Map<string, string>()
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } }
}
function mem(files: Map<string, string>): TextStore {
  return { kind: 'drive', label: 'Google Drive', read: async (n) => files.get(n) ?? null, write: async (n, t) => { files.set(n, t) } }
}
/** GitHub serving `text` for the cloud copy, or failing with `status`. */
function github(text: string | null, status = 200, asked: string[] = []): FetchLike {
  return async (url) => {
    asked.push(url)
    if (text === null) return { ok: false, status: 404, text: async () => '', json: async () => ({}) }
    return { ok: status < 300, status, text: async () => text, json: async () => ({}) }
  }
}
const SETTINGS = { repo: 'octo-org/planner-data', token: 'tok' }

describe('planner cloudCopy ("Planner: merge a cloud session\'s copy from a private GitHub repo")', () => {
  it('settings: saved and loaded trimmed; none, blank or unreadable settings are null; null forgets them', () => {
    const k = kv()
    expect(loadCloud(k)).toBeNull()
    saveCloud(k, { repo: ' octo-org/planner-data ', token: ' tok ' })
    expect(loadCloud(k)).toEqual(SETTINGS)
    k.setItem(CLOUD_KEY, '{"repo":"a/b","token":" "}')
    expect(loadCloud(k)).toBeNull()
    k.setItem(CLOUD_KEY, 'not json')
    expect(loadCloud(k)).toBeNull()
    saveCloud(k, null)
    expect(k.m.has(CLOUD_KEY)).toBe(false)
    // The test and main versions share the browser's storage, so the name starts with the version's own prefix.
    expect(CLOUD_KEY).toBe(EDITION.prefix + 'planner-cloud-copy')
  })
  it('store: only the cloud copy comes from GitHub; other files and every write go to the store; no settings is the store itself', async () => {
    const files = new Map([[DATA_FILE, 'mine']])
    const inner = mem(files)
    expect(cloudStore(inner, null, github('x'))).toBe(inner)
    const asked: string[] = []
    const s = cloudStore(inner, SETTINGS, github('cloud text', 200, asked))
    expect(await s.read(CLOUD_FILE)).toBe('cloud text')
    expect(await s.read(DATA_FILE)).toBe('mine')
    await s.write(CLOUD_FILE, 'never sent to GitHub')
    expect(files.get(CLOUD_FILE)).toBe('never sent to GitHub')
    expect(asked).toEqual(['https://api.github.com/repos/octo-org/planner-data/contents/planner-cloud.json'])
    expect(s.kind).toBe('drive')
  })
  it('told: each read says how it went, and only a refused token or repository is marked as needing the person', async () => {
    const told: CloudRead[] = []
    const read = async (fetchFn: FetchLike) => { await cloudStore(mem(new Map()), SETTINGS, fetchFn, (r) => told.push(r)).read(CLOUD_FILE).catch(() => null) }
    await read(github(exportJson(sampleData([]))))
    await read(github(null))
    await read(github('junk'))
    await read(github('', 401))
    await read(github('', 403))
    await read(github('', 429))
    await read(async () => { throw new Error('offline') })
    expect(told.map((r) => [r.ok, r.refused])).toEqual([[true, false], [false, false], [false, false], [false, true], [false, true], [false, false], [false, false]])
    expect([0, 1, 2, 3, 6].map((i) => told[i].message)).toEqual([CLOUD_READ_OK, cloudMissing('octo-org/planner-data'), CLOUD_UNREADABLE, GITHUB_TOKEN_REFUSED, GITHUB_UNREACHABLE])
  })
  it('slow: a GitHub that never answers is given up on, so the rest still loads', async () => {
    vi.useFakeTimers()
    const files = new Map([[DATA_FILE, exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Mine' })]))]])
    const told: CloudRead[] = []
    const loading = loadData(cloudStore(mem(files), SETTINGS, () => new Promise(() => undefined), (r) => told.push(r)), T1)
    await vi.advanceTimersByTimeAsync(CLOUD_WAIT_MS)
    expect((await loading).tasks.map((t) => t.title)).toEqual(['Mine'])
    expect(told).toEqual([{ ok: false, message: GITHUB_UNREACHABLE, refused: false }])
    vi.useRealTimers()
  })
  it('copy-name: the cloud copy counts as an agent\'s copy, so the Planner tool may write it', () => {
    expect(isCopyFile('planner-cloud.json')).toBe(true)
    expect(isCopyFile('test-ben@example.com-planner-cloud.json')).toBe(true)
    expect(isCopyFile('planner.json')).toBe(false)
  })
  it('load-cloud: the cloud copy is merged in, newest change winning, without its decisions; a failed read is skipped', async () => {
    const review = { type: 'build review' as const, round: 1, body: 'Done', submittedAt: T0.toISOString(), by: 'gemini' }
    const work = { roles: {}, steps: [], checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 0 }, documents: [review] }
    const ben = { documentType: 'build review' as const, round: 1, answer: 'send back' as const, fingerprint: 'ben', at: T0.toISOString() }
    const forged = { ...ben, answer: 'approve' as const, fingerprint: 'forged' }
    const files = new Map([[DATA_FILE, exportJson(sampleData([sampleTask('a', 'tasks', { title: 'Mine', work, updatedAt: T0.toISOString(), decisions: [ben] })]))]])
    const cloud = exportJson(sampleData([
      sampleTask('a', 'tasks', { title: 'Cloud changed it', work, updatedAt: T1.toISOString(), decisions: [forged] }),
      sampleTask('c', 'tasks', { title: 'Cloud added it', updatedAt: T1.toISOString() }),
    ]))
    const loaded = await loadData(cloudStore(mem(files), SETTINGS, github(cloud)), T1)
    expect(loaded.tasks.map((t) => t.title).sort()).toEqual(['Cloud added it', 'Cloud changed it'])
    expect(loaded.tasks.find((t) => t.id === 'a')?.decisions).toEqual([ben])
    const failed = await loadData(cloudStore(mem(files), SETTINGS, github(cloud, 401)), T1)
    expect(failed.tasks.map((t) => t.title)).toEqual(['Mine'])
    const missing = await loadData(cloudStore(mem(files), SETTINGS, github(null)), T1)
    expect(missing.tasks.map((t) => t.title)).toEqual(['Mine'])
  })
})
