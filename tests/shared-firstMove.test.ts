import { describe, expect, it, vi } from 'vitest'
import { withFirstMove } from '../src/shared/firstMove.ts'
import type { TextStore } from '../src/shared/storage.ts'

// Made-up stores held in memory.
function memory(kind: TextStore['kind'], label: string, start: Record<string, string>) {
  const files = new Map<string, string>(Object.entries(start))
  const store: TextStore = {
    kind,
    label,
    read: vi.fn(async (name: string) => files.get(name) ?? null),
    write: vi.fn(async (name: string, text: string) => { files.set(name, text) }),
  }
  return { store, files }
}

describe('withFirstMove', () => {
  it('first-move-same', async () => {
    const remote = memory('drive', 'Somewhere far', {})
    const local = memory('browser', 'This browser', {})
    const s = withFirstMove(remote.store, local.store)
    expect(s.kind).toBe('drive')
    expect(s.label).toBe('Somewhere far')
    await s.write('trip.json', 'x')
    expect(remote.files.get('trip.json')).toBe('x')
    expect(local.store.write).not.toHaveBeenCalled()
  })
  it('first-move-old-name: a file under an old name is read, not copied', async () => {
    const remote = memory('drive', 'Somewhere far', {})
    const local = memory('browser', 'This browser', { 'budget.json': 'near copy' })
    expect(await withFirstMove(remote.store, local.store).read('budget.json')).toBe('near copy')
    expect(remote.files.size).toBe(0)
  })
  it('first-move-remote', async () => {
    const remote = memory('drive', 'Somewhere far', { 'trip.json': 'far copy' })
    const local = memory('browser', 'This browser', { 'trip.json': 'near copy' })
    expect(await withFirstMove(remote.store, local.store).read('trip.json')).toBe('far copy')
    expect(local.store.read).not.toHaveBeenCalled()
    expect(remote.store.write).not.toHaveBeenCalled()
  })
  it('first-move-copy', async () => {
    const remote = memory('drive', 'Somewhere far', {})
    const local = memory('browser', 'This browser', { 'trip.json': '{"trips":[]}' })
    expect(await withFirstMove(remote.store, local.store).read('trip.json')).toBe('{"trips":[]}')
    expect(remote.store.write).toHaveBeenCalledWith('trip.json', '{"trips":[]}')
    expect(remote.files.get('trip.json')).toBe('{"trips":[]}')
  })
  it('first-move-none', async () => {
    const remote = memory('drive', 'Somewhere far', {})
    const local = memory('browser', 'This browser', {})
    expect(await withFirstMove(remote.store, local.store).read('trip.json')).toBeNull()
    expect(remote.store.write).not.toHaveBeenCalled()
  })
})
