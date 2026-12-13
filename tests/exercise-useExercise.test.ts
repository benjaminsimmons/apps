// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { PLAN_NAME_BLANK, addPlan } from '../src/exercise/plans.ts'
import { DATA_FILE, UNREADABLE_FILE } from '../src/exercise/persist.ts'
import { exportJson, parseJson } from '../src/exercise/transfer.ts'
import { emptyExerciseData, type ExerciseData, type Plan } from '../src/exercise/types.ts'
import { LOAD_FAILED, systemClock, useExercise, type Change } from '../src/exercise/useExercise.ts'
import { sampleData, samplePlan } from './exercise-fixtures.ts'

const NOW = new Date(2027, 0, 3, 9, 30)
const clock = (): Date => NOW

function memStore(initial: string | null, failWrites = false): TextStore & { files: Map<string, string> } {
  const files = new Map<string, string>()
  if (initial !== null) files.set(DATA_FILE, initial)
  return {
    kind: 'browser', label: 'Test', files,
    read: async (name: string) => files.get(name) ?? null,
    write: async (name: string, text: string) => {
      if (failWrites) throw new Error('disk full')
      files.set(name, text)
    },
  }
}
const mornings = (d: ExerciseData, now: Date): ExerciseData => addPlan(d, 'Mornings', now, 'mornings')

describe('useExercise', () => {
  it('starts-empty', () => {
    const { result } = renderHook(() => useExercise(memStore(null), clock))
    expect(result.current.loaded).toBe(false)
    expect(result.current.data).toEqual(emptyExerciseData())
  })
  it('loads', async () => {
    const { result } = renderHook(() => useExercise(memStore(exportJson(sampleData())), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.data).toEqual(sampleData())
  })
  it('load-failed', async () => {
    const { result } = renderHook(() => useExercise(memStore('junk'), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    expect(result.current.message).toBe(LOAD_FAILED)
    expect(result.current.data).toEqual(emptyExerciseData())
  })
  it('today', () => {
    const { result } = renderHook(() => useExercise(memStore(null), clock))
    expect(result.current.today).toBe('2027-01-03')
  })
  it('save-state-type', () => {
    // Read from the project folder: under jsdom, import.meta.url is not a file address.
    const source = readFileSync('src/exercise/useExercise.ts', 'utf8')
    expect(source).toContain("import type { SaveState } from '../shared/TopBar.tsx'")
    expect(source).toContain("import { todayString } from '../shared/dates.ts'")
    expect(source).not.toMatch(/type SaveState\s*=/)
  })
  it('run-ok', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useExercise(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = false
    act(() => { ok = result.current.run(mornings) })
    expect(ok).toBe(true)
    expect(result.current.data.plans[0].name).toBe('Mornings')
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').plans[0].updatedAt).toBe(NOW.toISOString())
    const f = memStore(null, true)
    const r2 = renderHook(() => useExercise(f, clock)).result
    await waitFor(() => expect(r2.current.loaded).toBe(true))
    act(() => { r2.current.run(mornings) })
    await waitFor(() => expect(r2.current.saveState).toBe('failed'))
  })
  it('run-error', async () => {
    const { result } = renderHook(() => useExercise(memStore(null), clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    let ok = true
    act(() => { ok = result.current.run((d: ExerciseData, now: Date) => addPlan(d, ' ', now, 'x')) })
    expect(ok).toBe(false)
    expect(result.current.message).toBe(PLAN_NAME_BLANK)
    expect(result.current.data).toEqual(emptyExerciseData())
    expect(() => act(() => { result.current.run(() => { throw new Error('boom') }) })).toThrow('boom')
  })
  it('save-order', async () => {
    const s = memStore(null)
    const { result } = renderHook(() => useExercise(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => {
      result.current.run((d: ExerciseData, now: Date) => addPlan(d, 'A', now, 'a'))
      result.current.run((d: ExerciseData, now: Date) => addPlan(d, 'B', now, 'b'))
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(parseJson(s.files.get(DATA_FILE) ?? '').plans.map((m: Plan) => m.id)).toEqual(['a', 'b'])
  })
  it('store-switch', async () => {
    const first = memStore(exportJson(sampleData()))
    const second = memStore(exportJson({ version: 1, types: [], exercises: [], plans: [samplePlan({ id: 'mornings', name: 'Mornings' })], logs: [] }))
    const { result, rerender } = renderHook(({ store }) => useExercise(store, clock), { initialProps: { store: first as TextStore } })
    await waitFor(() => expect(result.current.loaded).toBe(true))
    rerender({ store: second })
    await waitFor(() => expect(result.current.data.plans.map((m: Plan) => m.id)).toEqual(['plan1', 'plan2', 'mornings']))
    await waitFor(() => expect(parseJson(second.files.get(DATA_FILE) ?? '').plans).toHaveLength(3))
  })
  it('clear-message', async () => {
    const { result } = renderHook(() => useExercise(memStore('junk'), clock))
    await waitFor(() => expect(result.current.message).toBe(LOAD_FAILED))
    act(() => result.current.clearMessage())
    expect(result.current.message).toBe('')
  })
  it('default-clock', () => {
    expect(systemClock()).toBeInstanceOf(Date)
    expect(Math.abs(systemClock().getTime() - Date.now())).toBeLessThan(1000)
  })
  it('replace-unreadable', async () => {
    const s = memStore('junk')
    const { result } = renderHook(() => useExercise(s, clock))
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => { result.current.run(mornings) })
    await waitFor(() => expect(result.current.saveState).toBe('failed'))
    expect(s.files.get(DATA_FILE)).toBe('junk')
    act(() => {
      const runReplacing = result.current.run as (change: Change, replaceUnreadable: boolean) => boolean
      runReplacing((d: ExerciseData, now: Date) => addPlan(d, 'Evenings', now, 'evenings'), true)
    })
    await waitFor(() => expect(result.current.saveState).toBe('saved'))
    expect(s.files.get(UNREADABLE_FILE)).toBe('junk')
    expect(parseJson(s.files.get(DATA_FILE) ?? '').plans.map((m: Plan) => m.name)).toEqual(['Mornings', 'Evenings'])
  })
})
