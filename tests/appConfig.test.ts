// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AI_LOG_KEY, GEMINI_KEY, MICROSOFT_CLIENT_ID, ONEDRIVE_RECONNECT, ONEDRIVE_SIGN_IN_FAILED, SETTINGS_FILE, fetchFn, takeSignInReply,
} from '../src/appConfig.ts'
import { readAiLog } from '../src/shared/aiLog.ts'
import { SIGN_IN_ITEM, STORAGE_ITEM, savedToken } from '../src/shared/driveSignIn.ts'
import { ONEDRIVE_SIGN_IN_ITEM, SIGN_IN_FOR_ITEM } from '../src/shared/oneDriveSignIn.ts'

describe('appConfig', () => {
  beforeEach(() => { window.localStorage.clear(); window.location.hash = '' })
  it('names: the main version keeps its own key and settings file', () => {
    expect(GEMINI_KEY).toBe('apps:gemini-key')
    expect(SETTINGS_FILE).toBe('settings.json')
  })
  it('no-reply: an ordinary address is left alone', () => {
    window.location.hash = '#/trip'
    window.localStorage.setItem('apps:' + SIGN_IN_FOR_ITEM, 'onedrive')
    expect(takeSignInReply()).toBeNull()
    expect(window.location.hash).toBe('#/trip')
    expect(window.localStorage.length).toBe(1)
  })
  it('sign-in-reply: a Google reply with no note of the service is kept as Google Drive', () => {
    window.location.hash = '#access_token=fake-google&token_type=Bearer&expires_in=3600&state=%23%2Fmenu'
    expect(takeSignInReply()).toMatchObject({ kind: 'signed-in', token: 'fake-google', state: '#/menu', service: 'drive' })
    expect(window.location.hash).toBe('#/menu')
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBe('drive')
    expect(savedToken(window.localStorage, 'apps:', Date.now())).toBe('fake-google')
    expect(window.localStorage.getItem('apps:' + ONEDRIVE_SIGN_IN_ITEM)).toBeNull()
  })
  it('sign-in-reply: a OneDrive reply is kept as OneDrive, apart from Google', () => {
    window.localStorage.setItem('apps:' + SIGN_IN_FOR_ITEM, 'onedrive')
    window.location.hash = '#access_token=fake-ms&token_type=Bearer&expires_in=3600&state=%23%2Ftrip%2Fsettings'
    expect(takeSignInReply()).toMatchObject({ kind: 'signed-in', token: 'fake-ms', state: '#/trip/settings', service: 'onedrive' })
    expect(window.location.hash).toBe('#/trip/settings')
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBe('onedrive')
    expect(savedToken(window.localStorage, 'apps:', Date.now(), ONEDRIVE_SIGN_IN_ITEM)).toBe('fake-ms')
    expect(window.localStorage.getItem('apps:' + SIGN_IN_ITEM)).toBeNull()
    expect(window.localStorage.getItem('apps:' + SIGN_IN_FOR_ITEM)).toBeNull()
  })
  it('sign-in-reply: a failed OneDrive reply says which service failed and changes no choice', () => {
    window.localStorage.setItem('apps:' + SIGN_IN_FOR_ITEM, 'onedrive')
    window.location.hash = '#error=access_denied&state=%23%2Fplanner'
    expect(takeSignInReply()).toMatchObject({ kind: 'failed', error: 'access_denied', state: '#/planner', service: 'onedrive' })
    expect(window.location.hash).toBe('#/planner')
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBeNull()
    expect(window.localStorage.getItem('apps:' + SIGN_IN_FOR_ITEM)).toBeNull()
  })
  it('onedrive-names', () => {
    expect(ONEDRIVE_RECONNECT).toBe('Your OneDrive sign-in has run out. Sign in again to keep saving there.')
    expect(ONEDRIVE_SIGN_IN_FAILED).toBe('OneDrive sign-in did not finish, so your data stays where it was.')
    expect(typeof MICROSOFT_CLIENT_ID).toBe('string')
  })
  it('ai-log: every Gemini request through the apps\' fetch is logged in this browser, under the app it came from', async () => {
    expect(AI_LOG_KEY).toBe('apps:ai-log')
    const answer = { candidates: [{ content: { parts: [{ text: 'Hi' }] } }], usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 1 } }
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => answer, text: async () => '' })))
    window.location.hash = '#/menu/meals'
    const r = await fetchFn('https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent', { method: 'POST', body: JSON.stringify({ contents: [{ parts: [{ text: 'Hello?' }] }] }) })
    expect(await r.json()).toEqual(answer)
    expect(readAiLog(window.localStorage, AI_LOG_KEY)).toMatchObject([{ app: 'menu', model: 'm1', sent: 'Hello?', received: 'Hi', inputTokens: 3, outputTokens: 1 }])
    await fetchFn('https://www.googleapis.com/drive/v3/files', { method: 'GET' })
    expect(readAiLog(window.localStorage, AI_LOG_KEY)).toHaveLength(1)
    vi.unstubAllGlobals()
  })
})
