import { describe, expect, it, vi } from 'vitest'
import {
  GOOGLE_SIGN_IN, SIGN_IN_ITEM, STORAGE_ITEM, namedStore, readSignInReply, saveSignIn, savedToken, signInUrl,
} from '../src/shared/driveSignIn.ts'
import type { TextStore } from '../src/shared/storage.ts'

// Made-up client ids and tokens only; nothing here reaches Google.
const kv = () => {
  const items = new Map<string, string>()
  return { items, getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) }
}

describe('driveSignIn', () => {
  it('url', () => {
    const url = signInUrl('made-up-client', 'https://example.test/apps/', 'scope-a', '#/trip/settings')
    expect(url).toBe(GOOGLE_SIGN_IN + '?client_id=made-up-client&redirect_uri=https%3A%2F%2Fexample.test%2Fapps%2F'
      + '&response_type=token&scope=scope-a&include_granted_scopes=true&state=%23%2Ftrip%2Fsettings')
  })
  it('reply', () => {
    const reply = readSignInReply('#access_token=fake-token&token_type=Bearer&expires_in=3599&state=%23%2Ftrip%2Fsettings', 1000)
    expect(reply).toEqual({ kind: 'signed-in', token: 'fake-token', expiresAt: 1000 + 3_599_000, state: '#/trip/settings' })
  })
  it('reply-failed', () => {
    expect(readSignInReply('#error=access_denied&state=%23%2Fplanner', 0)).toEqual({ kind: 'failed', error: 'access_denied', state: '#/planner' })
  })
  it('reply-state', () => {
    expect(readSignInReply('#access_token=t&expires_in=10', 0)).toMatchObject({ state: '#/' })
    expect(readSignInReply('#error=x&state=https%3A%2F%2Fevil.test', 0)).toMatchObject({ state: '#/' })
  })
  it('not-a-reply', () => {
    expect(readSignInReply('#/trip/settings', 0)).toBeNull()
    expect(readSignInReply('', 0)).toBeNull()
  })
  it('save', () => {
    const k = kv()
    saveSignIn(k, 'apps-test:', 'fake-token', 5000)
    expect(JSON.parse(k.items.get('apps-test:' + SIGN_IN_ITEM) ?? '')).toEqual({ token: 'fake-token', expiresAt: 5000 })
    expect(STORAGE_ITEM).toBe('storage')
  })
  it('saved-token', () => {
    const k = kv()
    expect(savedToken(k, 'apps:', 0)).toBe('')
    saveSignIn(k, 'apps:', 'fake-token', 100_000)
    expect(savedToken(k, 'apps:', 39_999)).toBe('fake-token')
    expect(savedToken(k, 'apps:', 40_000)).toBe('')
    expect(savedToken(k, 'apps-test:', 0)).toBe('')
    k.items.set('apps:' + SIGN_IN_ITEM, 'not json')
    expect(savedToken(k, 'apps:', 0)).toBe('')
  })
  it('sign-in-item', () => {
    const k = kv()
    saveSignIn(k, 'apps:', 'other-token', 100_000, 'onedrive-sign-in')
    expect(JSON.parse(k.items.get('apps:onedrive-sign-in') ?? '')).toEqual({ token: 'other-token', expiresAt: 100_000 })
    expect(k.items.has('apps:' + SIGN_IN_ITEM)).toBe(false)
    expect(savedToken(k, 'apps:', 0, 'onedrive-sign-in')).toBe('other-token')
    expect(savedToken(k, 'apps:', 0)).toBe('')
    saveSignIn(k, 'apps:', 'google-token', 100_000)
    expect(savedToken(k, 'apps:', 0)).toBe('google-token')
    expect(savedToken(k, 'apps:', 0, 'onedrive-sign-in')).toBe('other-token')
  })
  it('named', async () => {
    const base: TextStore = { kind: 'drive', label: 'Google Drive', read: vi.fn(async () => 'text'), write: vi.fn(async () => undefined) }
    const named = namedStore(base, 'test-')
    expect(named.kind).toBe('drive')
    expect(named.label).toBe('Google Drive')
    expect(await named.read('trip.json')).toBe('text')
    expect(base.read).toHaveBeenCalledWith('test-trip.json')
    await named.write('trip.json', 'x')
    expect(base.write).toHaveBeenCalledWith('test-trip.json', 'x')
    await namedStore(base, '').read('trip.json')
    expect(base.read).toHaveBeenLastCalledWith('trip.json')
  })
})
