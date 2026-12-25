import { describe, expect, it } from 'vitest'
import { readSignInReply } from '../src/shared/driveSignIn.ts'
import {
  MICROSOFT_SIGN_IN, ONEDRIVE_SCOPE, ONEDRIVE_SIGN_IN_ITEM, SIGN_IN_FOR_ITEM, markSignIn, oneDriveSignInUrl, takeSignInFor,
} from '../src/shared/oneDriveSignIn.ts'

// Made-up client ids and tokens only; nothing here reaches Microsoft.
const kv = () => {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  }
}

describe('oneDriveSignIn', () => {
  it('url', () => {
    expect(oneDriveSignInUrl('made-up-client', 'https://example.test/apps/', '#/trip/settings')).toBe(
      MICROSOFT_SIGN_IN + '?client_id=made-up-client&response_type=token&redirect_uri=https%3A%2F%2Fexample.test%2Fapps%2F'
        + '&scope=Files.ReadWrite.AppFolder&response_mode=fragment&state=%23%2Ftrip%2Fsettings',
    )
    expect(MICROSOFT_SIGN_IN).toBe('https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
    // Microsoft's reply is read by the same reader as Google's.
    expect(readSignInReply('#access_token=fake-ms&token_type=Bearer&expires_in=3600&scope=Files.ReadWrite.AppFolder&state=%23%2Fplanner', 0))
      .toEqual({ kind: 'signed-in', token: 'fake-ms', expiresAt: 3_600_000, state: '#/planner' })
  })
  it('mark', () => {
    const k = kv()
    markSignIn(k, 'apps-test:', 'onedrive')
    expect(k.items.get('apps-test:' + SIGN_IN_FOR_ITEM)).toBe('onedrive')
    markSignIn(k, 'apps-test:', 'drive')
    expect(k.items.get('apps-test:' + SIGN_IN_FOR_ITEM)).toBe('drive')
  })
  it('take', () => {
    const k = kv()
    markSignIn(k, 'apps:', 'onedrive')
    expect(takeSignInFor(k, 'apps:')).toBe('onedrive')
    expect(k.items.has('apps:' + SIGN_IN_FOR_ITEM)).toBe(false)
    expect(takeSignInFor(k, 'apps:')).toBe('drive')
    k.items.set('apps:' + SIGN_IN_FOR_ITEM, 'something odd')
    expect(takeSignInFor(k, 'apps:')).toBe('drive')
    expect(k.items.has('apps:' + SIGN_IN_FOR_ITEM)).toBe(false)
    markSignIn(k, 'apps-test:', 'onedrive')
    expect(takeSignInFor(k, 'apps:')).toBe('drive')
  })
  it('names', () => {
    expect(ONEDRIVE_SIGN_IN_ITEM).toBe('onedrive-sign-in')
    expect(SIGN_IN_FOR_ITEM).toBe('sign-in-for')
    expect(ONEDRIVE_SCOPE).toBe('Files.ReadWrite.AppFolder')
  })
})
