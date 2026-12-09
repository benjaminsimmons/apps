import { describe, expect, it } from 'vitest'
import { DRIVE_SCOPE, googleTokenGetter, type GoogleLike, type TokenReply } from '../src/shared/googleAuth.ts'

function fakeGoogle(replies: TokenReply[]) {
  const log = { inits: 0, requests: 0, config: { client_id: '', scope: '' } }
  const google: GoogleLike = {
    accounts: {
      oauth2: {
        initTokenClient(config: { client_id: string; scope: string; callback: (reply: TokenReply) => void }) {
          log.inits += 1
          log.config = { client_id: config.client_id, scope: config.scope }
          return {
            requestAccessToken() {
              const reply = replies[log.requests] ?? { error: 'none left' }
              log.requests += 1
              setTimeout(() => config.callback(reply), 0)
            },
          }
        },
      },
    },
  }
  return { google, log }
}

describe('googleAuth', () => {
  it('not-set-up', async () => {
    const g = fakeGoogle([{ access_token: 't1' }])
    await expect(googleTokenGetter(g.google, '', DRIVE_SCOPE, () => 0)()).rejects.toThrow('Google sign-in is not set up yet.')
    expect(g.log.inits).toBe(0)
  })
  it('sign-in', async () => {
    const g = fakeGoogle([{ access_token: 't1' }])
    expect(await googleTokenGetter(g.google, 'client-1', DRIVE_SCOPE, () => 0)()).toBe('t1')
    expect(g.log.config).toEqual({ client_id: 'client-1', scope: DRIVE_SCOPE })
    expect(g.log.requests).toBe(1)
  })
  it('failed', async () => {
    await expect(googleTokenGetter(fakeGoogle([{ error: 'access_denied' }]).google, 'c', DRIVE_SCOPE, () => 0)()).rejects.toThrow(
      'Google sign-in failed: access_denied',
    )
    await expect(googleTokenGetter(fakeGoogle([{}]).google, 'c', DRIVE_SCOPE, () => 0)()).rejects.toThrow('Google sign-in failed: cancelled')
  })
  it('reuse', async () => {
    let t = 1000
    const g = fakeGoogle([{ access_token: 't1' }, { access_token: 't2' }])
    const get = googleTokenGetter(g.google, 'c', DRIVE_SCOPE, () => t)
    expect(await get()).toBe('t1')
    t += 2_999_000
    expect(await get()).toBe('t1')
    expect(g.log.requests).toBe(1)
    t += 2_000
    expect(await get()).toBe('t2')
    expect(g.log.requests).toBe(2)
    expect(g.log.inits).toBe(1)
  })
})
