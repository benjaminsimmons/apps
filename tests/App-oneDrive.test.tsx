// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App, nav } from '../src/App.tsx'
import { ONEDRIVE_RECONNECT } from '../src/appConfig.ts'
import { STORAGE_ITEM, savedToken } from '../src/shared/driveSignIn.ts'
import { MICROSOFT_SIGN_IN, ONEDRIVE_SIGN_IN_ITEM, SIGN_IN_FOR_ITEM } from '../src/shared/oneDriveSignIn.ts'

// A made-up Microsoft client, so Use OneDrive is offered. Nothing here reaches Microsoft.
vi.mock('../src/appConfig.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/appConfig.ts')>()),
  MICROSOFT_CLIENT_ID: 'made-up-client',
}))

// A made-up OneDrive with no files yet: every lookup is "not found", every upload is kept.
function emptyOneDrive() {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: { method?: string }) => {
    const status = init?.method === 'PUT' ? 201 : 404
    return { ok: status < 400, status, json: async (): Promise<unknown> => ({}), text: async (): Promise<string> => '' }
  }))
}

describe('App with OneDrive', () => {
  beforeEach(() => { window.localStorage.clear(); window.location.hash = '' })
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('providers: every Settings page offers Use OneDrive, which leaves for Microsoft', async () => {
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    window.location.hash = '#/trip/settings'
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Use OneDrive' }))
    expect(to.mock.lastCall?.[0].startsWith(MICROSOFT_SIGN_IN + '?client_id=made-up-client&')).toBe(true)
    expect(window.localStorage.getItem('apps:' + SIGN_IN_FOR_ITEM)).toBe('onedrive')
  })
  it('sign-in-reply: coming back from Microsoft saves in OneDrive and returns to the page', async () => {
    emptyOneDrive()
    window.localStorage.setItem('apps:' + SIGN_IN_FOR_ITEM, 'onedrive')
    window.location.hash = '#access_token=fake-ms&token_type=Bearer&expires_in=3600&state=%23%2Ftrip%2Fsettings'
    render(<App />)
    expect((await screen.findByText('OneDrive', { selector: 'strong' })).tagName).toBe('STRONG')
    expect(window.location.hash).toBe('#/trip/settings')
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBe('onedrive')
    expect(savedToken(window.localStorage, 'apps:', Date.now(), ONEDRIVE_SIGN_IN_ITEM)).toBe('fake-ms')
  })
  it('notices: a OneDrive sign-in that has run out asks to reconnect', async () => {
    emptyOneDrive()
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'onedrive')
    window.location.hash = '#/trip'
    render(<App />)
    expect(screen.getByText(ONEDRIVE_RECONNECT).tagName).toBe('P')
    await userEvent.click(screen.getByRole('button', { name: 'Reconnect OneDrive' }))
    expect(to.mock.lastCall?.[0].startsWith(MICROSOFT_SIGN_IN)).toBe(true)
  })
})
