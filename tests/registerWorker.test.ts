import { describe, expect, it, vi } from 'vitest'
import { workerRegister, type WorkerSupport } from '../src/registerWorker.ts'

const settle = () => new Promise((done) => { setTimeout(done, 0) })

function browser({ waiting = false, controlled = true } = {}) {
  const on: Record<string, () => void> = {}
  const worker = { state: 'installing', postMessage: vi.fn(), addEventListener: (_: string, f: () => void) => { on.state = f } }
  const made = { waiting: waiting ? worker : null as typeof worker | null, installing: null as typeof worker | null, addEventListener: (_: string, f: () => void) => { on.found = f } }
  const workers = { controller: controlled ? {} : null, register: vi.fn(async () => made), addEventListener: (_: string, f: () => void) => { on.changed = f } }
  const arrives = () => { made.installing = worker; on.found(); worker.state = 'installed'; made.waiting = worker; on.state() }
  return { workers: workers as unknown as WorkerSupport, register: workers.register, worker, on, arrives }
}

describe('registerWorker', () => {
  it('is named from the site start, so one worker covers every app', async () => {
    const b = browser()
    workerRegister('/apps/test/', b.workers, vi.fn())({})
    expect(b.register).toHaveBeenCalledExactlyOnceWith('/apps/test/sw.js', { scope: '/apps/test/' })
  })
  it('a new version is told once, and switching to it reloads the page', async () => {
    const b = browser()
    const told = vi.fn(); const reload = vi.fn()
    const update = workerRegister('/', b.workers, reload)({ onNeedRefresh: told })
    await settle()
    expect(told).not.toHaveBeenCalled()
    b.arrives(); b.on.state()
    expect(told).toHaveBeenCalledTimes(1)
    await update()
    expect(b.worker.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'SKIP_WAITING' })
    b.on.changed()
    expect(reload).toHaveBeenCalledTimes(1)
  })
  it('one already waiting is told, and the very first install is not', async () => {
    const told = vi.fn()
    workerRegister('/', browser({ waiting: true }).workers, vi.fn())({ onNeedRefresh: told })
    await settle()
    expect(told).toHaveBeenCalledTimes(1)
    const first = browser({ controlled: false })
    workerRegister('/', first.workers, vi.fn())({ onNeedRefresh: told })
    await settle()
    first.arrives()
    expect(told).toHaveBeenCalledTimes(1)
  })
  it('a browser with no service workers is left alone', () => {
    expect(() => workerRegister('/', undefined, vi.fn())({})).not.toThrow()
  })
})
