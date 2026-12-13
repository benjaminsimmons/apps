import { describe, expect, it } from 'vitest'
import { browserStore, type TextStore } from '../src/shared/storage.ts'
import { DATA_FILE, SAVE_BLOCKED, UNREADABLE_FILE, loadData, saveData } from '../src/exercise/persist.ts'
import { BAD_BACKUP, exportJson, parseJson } from '../src/exercise/transfer.ts'
import { ExerciseError, emptyExerciseData, type Exercise } from '../src/exercise/types.ts'
import { sampleData, sampleExercise } from './exercise-fixtures.ts'

function mem(): { m: Map<string, string>; store: TextStore } {
  const m = new Map<string, string>()
  return { m, store: browserStore({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }, '') }
}

describe('exercise persist', () => {
  it('load-empty', async () => {
    expect(await loadData(mem().store)).toEqual(emptyExerciseData())
    expect(DATA_FILE).toBe('exercise.json')
  })
  it('load', async () => {
    const s = mem()
    s.m.set(DATA_FILE, exportJson(sampleData()))
    expect(await loadData(s.store)).toEqual(sampleData())
    s.m.set(DATA_FILE, 'junk')
    await expect(loadData(s.store)).rejects.toThrow(BAD_BACKUP)
  })
  it('save-new', async () => {
    const s = mem()
    const d = sampleData()
    expect(await saveData(s.store, d)).toBe(d)
    expect(s.m.get(DATA_FILE)).toBe(exportJson(d))
  })
  it('save-merge', async () => {
    const s = mem()
    const stored = sampleData()
    stored.exercises.push(sampleExercise('lunge', 'Lunge', 'reps'))
    s.m.set(DATA_FILE, exportJson(stored))
    const merged = await saveData(s.store, sampleData())
    expect(merged.exercises.map((e: Exercise) => e.id)).toEqual(['squat', 'pushup', 'plank', 'curl', 'walk', 'lunge'])
    expect(parseJson(s.m.get(DATA_FILE) ?? '')).toEqual(merged)
  })
  it('save-unreadable', async () => {
    const s = mem()
    s.m.set(DATA_FILE, 'junk')
    let caught: unknown = null
    try { await saveData(s.store, sampleData()) } catch (e) { caught = e }
    expect(caught instanceof ExerciseError).toBe(true)
    expect((caught as Error).message).toBe(SAVE_BLOCKED)
    expect(s.m.get(DATA_FILE)).toBe('junk')
  })
  it('save-replace', async () => {
    const s = mem()
    s.m.set(DATA_FILE, 'junk')
    const d = sampleData()
    expect(await saveData(s.store, d, true)).toBe(d)
    expect(s.m.get(UNREADABLE_FILE)).toBe('junk')
    expect(parseJson(s.m.get(DATA_FILE) ?? '')).toEqual(d)
    expect(UNREADABLE_FILE).toBe('exercise.unreadable.json')
  })
})
