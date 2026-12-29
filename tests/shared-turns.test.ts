import { describe, expect, it } from 'vitest'
import { inTurn } from '../src/shared/turns.ts'

/** The browser's locks, as far as `inTurn` uses them: one holder a name, and a wait that can be given up. */
function fakeLocks(): LockManager {
  let last: Promise<unknown> = Promise.resolve()
  return {
    request: (_name: string, options: { signal: AbortSignal }, work: () => Promise<unknown>) => {
      const before = last
      const mine = new Promise((resolve, reject) => {
        let gone = false
        options.signal.addEventListener('abort', () => { gone = true; reject(new Error('aborted')) })
        void before.then(() => { if (!gone) work().then(resolve, reject) })
      })
      last = mine.catch(() => undefined)
      return mine
    },
  } as unknown as LockManager
}
const pause = (ms: number) => new Promise((done) => { setTimeout(done, ms) })

describe('inTurn', () => {
  it('two pages that read, wait and save one at a time lose neither change', async () => {
    const locks = fakeLocks()
    let file: string[] = []
    const add = (text: string) => inTurn('f', async () => { const read = file; await pause(5); file = [...read, text] }, locks)
    await Promise.all([add('a'), add('b')])
    expect(file).toEqual(['a', 'b'])
  })
  it('a page that has stalled is not waited for longer than the limit', async () => {
    const locks = fakeLocks()
    void inTurn('f', () => new Promise(() => undefined), locks)
    expect(await inTurn('f', async () => 'done', locks, 10)).toBe('done')
  })
  it('work that fails, fails once, and with no locks the work just runs', async () => {
    let runs = 0
    const fail = () => { runs += 1; return Promise.reject(new Error('no')) }
    await expect(inTurn('f', fail, fakeLocks())).rejects.toThrow('no')
    expect(runs).toBe(1)
    expect(await inTurn('f', async () => 1, null)).toBe(1)
  })
})
