import { afterEach, describe, expect, it, vi } from 'vitest'
import { onUpdateReady, reloadToUpdate, resetUpdates, startUpdates, UPDATE_READY, updateReady, type RegisterSW } from '../src/shared/pwaUpdate.ts'

function fakeRegister() {
  const update = vi.fn(() => Promise.resolve())
  let needRefresh: (() => void) | undefined
  const register: RegisterSW = vi.fn((options) => { needRefresh = options.onNeedRefresh; return update })
  return { register, update, fire: () => needRefresh?.() }
}

describe('shared pwaUpdate', () => {
  afterEach(() => { resetUpdates() })
  it('text', () => {
    expect(UPDATE_READY).toBe('A new version of the apps is ready.')
  })
  it('start', () => {
    const f = fakeRegister()
    startUpdates(f.register)
    expect(f.register).toHaveBeenCalledTimes(1)
    expect(updateReady()).toBe(false)
  })
  it('ready', () => {
    const f = fakeRegister()
    const heard = vi.fn()
    const gone = vi.fn()
    startUpdates(f.register)
    onUpdateReady(heard)
    const stop = onUpdateReady(gone)
    stop()
    f.fire()
    expect(updateReady()).toBe(true)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(gone).not.toHaveBeenCalled()
  })
  it('reload', () => {
    reloadToUpdate()
    const f = fakeRegister()
    startUpdates(f.register)
    reloadToUpdate()
    expect(f.update).toHaveBeenCalledWith(true)
  })
})
