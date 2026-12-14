import { describe, expect, it, vi } from 'vitest'
import { FOLDER_REOPEN, loadFolder, reopenFolder, saveFolder, savedFolderStore } from '../src/shared/savedFolder.ts'
import { fakeFolder, fakeIdb } from './fake-idb.ts'

describe('savedFolder', () => {
  it('keep: a saved folder comes back, and nothing kept gives null', async () => {
    const idb = fakeIdb()
    expect(await loadFolder(idb, 'apps:folder')).toBeNull()
    const first = fakeFolder('One', {})
    const second = fakeFolder('Two', {})
    await saveFolder(idb, 'apps:folder', first)
    await saveFolder(idb, 'apps:folder', second)
    expect(await loadFolder(idb, 'apps:folder')).toBe(second)
    expect(await loadFolder(idb, 'test:folder')).toBeNull()
  })
  it('saved-store: reads and writes the kept folder while permission is granted', async () => {
    const idb = fakeIdb()
    const files: Record<string, string> = { 'planner.json': '{"a":1}' }
    await saveFolder(idb, 'apps:folder', fakeFolder('OneDrive', files))
    const blocked = vi.fn()
    const store = savedFolderStore(idb, 'apps:folder', blocked)
    expect(store.kind).toBe('folder')
    expect(store.label).toBe('Folder on this computer')
    expect(await store.read('planner.json')).toBe('{"a":1}')
    expect(await store.read('trip.json')).toBeNull()
    await store.write('trip.json', 'x')
    expect(files['trip.json']).toBe('x')
    expect(blocked).not.toHaveBeenCalled()
  })
  it('saved-store: without permission, or with no folder kept, it asks for the OK and rejects', async () => {
    const idb = fakeIdb()
    const blocked = vi.fn()
    await expect(savedFolderStore(idb, 'apps:folder', blocked).read('planner.json')).rejects.toThrow(FOLDER_REOPEN)
    expect(blocked).toHaveBeenCalledTimes(1)
    const files: Record<string, string> = { 'planner.json': 'kept' }
    await saveFolder(idb, 'apps:folder', fakeFolder('OneDrive', files, 'prompt'))
    const store = savedFolderStore(idb, 'apps:folder', blocked)
    await expect(store.write('planner.json', 'new')).rejects.toThrow(FOLDER_REOPEN)
    expect(files['planner.json']).toBe('kept')
    expect(blocked).toHaveBeenCalledTimes(2)
  })
  it('reopen: asks the browser, and gives a folder store only when it is granted', async () => {
    const idb = fakeIdb()
    expect(await reopenFolder(idb, 'apps:folder')).toBeNull()
    const handle = fakeFolder('OneDrive', { 'menu.json': 'm' }, 'denied')
    await saveFolder(idb, 'apps:folder', handle)
    expect(await reopenFolder(idb, 'apps:folder')).toBeNull()
    handle.permission = 'granted'
    const store = await reopenFolder(idb, 'apps:folder')
    expect(handle.asked).toBe(2)
    expect(await store?.read('menu.json')).toBe('m')
    expect(store?.label).toBe('Folder: OneDrive')
  })
})
