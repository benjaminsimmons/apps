import { describe, expect, it, vi } from 'vitest'
import { saveSignIn } from '../src/shared/driveSignIn.ts'
import { tokenGetter } from '../src/shared/tokenGetter.ts'

// Made-up tokens only.
const kv = () => {
  const items = new Map<string, string>()
  return { items, getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) }
}

describe('tokenGetter', () => {
  it('token-saved', async () => {
    const k = kv()
    saveSignIn(k, 'apps:', 'fake-token', 100_000, 'made-up-item')
    const onMissing = vi.fn()
    const get = tokenGetter(k, 'apps:', 'made-up-item', () => 0, onMissing, 'Sign in again.')
    await expect(get()).resolves.toBe('fake-token')
    expect(onMissing).not.toHaveBeenCalled()
  })
  it('token-missing', async () => {
    const k = kv()
    saveSignIn(k, 'apps:', 'someone-elses-token', 100_000)
    const onMissing = vi.fn()
    const get = tokenGetter(k, 'apps:', 'made-up-item', () => 0, onMissing, 'Sign in again.')
    await expect(get()).rejects.toThrow('Sign in again.')
    expect(onMissing).toHaveBeenCalledTimes(1)
    saveSignIn(k, 'apps:', 'fake-token', 100_000, 'made-up-item')
    const late = tokenGetter(k, 'apps:', 'made-up-item', () => 40_000, onMissing, 'Sign in again.')
    await expect(late()).rejects.toThrow('Sign in again.')
    expect(onMissing).toHaveBeenCalledTimes(2)
  })
  it('token-each-call', async () => {
    const k = kv()
    const get = tokenGetter(k, 'apps:', 'made-up-item', () => 0, () => undefined, 'Sign in again.')
    await expect(get()).rejects.toThrow('Sign in again.')
    saveSignIn(k, 'apps:', 'new-token', 100_000, 'made-up-item')
    await expect(get()).resolves.toBe('new-token')
  })
})
