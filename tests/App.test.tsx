// @vitest-environment jsdom
import { RELEASES, currentVersions, versionParts } from '../src/shared/changelog.ts'
import { resetUpdates, startUpdates, UPDATE_READY } from '../src/shared/pwaUpdate.ts'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App, devGeminiKey, DRIVE_RECONNECT, DRIVE_SIGN_IN_FAILED, GEMINI_KEY, GOOGLE_CLIENT_ID, nav, SETTINGS_FILE, SIGN_IN_SCOPE } from '../src/App.tsx'
import { FOLDER_REOPEN } from '../src/shared/savedFolder.ts'
import { fakeFolder, fakeIdb } from './fake-idb.ts'
import { GOOGLE_SIGN_IN, SIGN_IN_ITEM, STORAGE_ITEM, saveSignIn } from '../src/shared/driveSignIn.ts'

// A made-up Google Drive: it lists files by name and records which token and names were asked for. No real Google calls.
function fakeDrive(files: Record<string, string> = {}) {
  const asked: { url: string; auth: string }[] = []
  const fetchFake = vi.fn(async (url: string, init?: { headers?: Record<string, string> }): Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }> => {
    asked.push({ url, auth: init?.headers?.Authorization ?? '' })
    const name = /name%3D'([^']+)'|name='([^']+)'/.exec(decodeURIComponent(url))
    const wanted = name ? (name[1] ?? name[2]) : ''
    if (url.includes('?q=')) {
      const found = wanted in files ? [{ id: 'id-' + wanted }] : []
      return { ok: true, status: 200, json: async (): Promise<unknown> => ({ files: found }), text: async (): Promise<string> => '' }
    }
    const id = /files\/id-([^?]+)\?alt=media/.exec(url)
    return { ok: true, status: 200, json: async (): Promise<unknown> => ({ id: 'new-id' }), text: async (): Promise<string> => (id ? files[id[1]] ?? '' : '') }
  })
  vi.stubGlobal('fetch', fetchFake)
  return asked
}

// A made-up Drive whose hidden app data folder holds the settings file. No real Google calls.
function fakeSettingsDrive(start: string | null) {
  const sent: { url: string; method: string; body: string }[] = []
  let content = start
  const reply = (json: unknown, text = '') => ({ ok: true, status: 200, json: async (): Promise<unknown> => json, text: async (): Promise<string> => text })
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    const body = init?.body ?? ''
    sent.push({ url, method: init?.method ?? 'GET', body })
    if (url.includes('spaces=appDataFolder')) return reply({ files: content === null ? [] : [{ id: 'settings-id' }] })
    if (url.includes('/files/settings-id?alt=media')) return reply({}, content ?? '')
    if (url.includes('/files/settings-id?uploadType=media')) { content = body; return reply({}) }
    if (url.includes('uploadType=multipart') && body.includes('appDataFolder')) { content = body.split('\r\n\r\n')[2].split('\r\n--')[0]; return reply({ id: 'settings-id' }) }
    if (url.includes('?q=')) return reply({ files: [] })
    return reply({ id: 'new-id' })
  }))
  return { sent, saved: (): Record<string, unknown> => JSON.parse(content ?? '{}') as Record<string, unknown> }
}

const goTo = async (hash: string) => {
  await act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.location.hash = ''
  })
  it('route', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeTruthy()
    await goTo('#/planner/my-day')
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'My Day' })).toBeTruthy())
  })
  it('pages', async () => {
    render(<App />)
    await goTo('#/privacy')
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeTruthy()
    await goTo('#/changes')
    expect(screen.getByRole('heading', { level: 1, name: 'What changed' })).toBeTruthy()
    await goTo('#/ai-usage')
    expect(screen.getByRole('heading', { level: 1, name: 'AI usage' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'AI usage' }).getAttribute('href')).toBe('#/ai-usage')
    await goTo('#/somewhere-else')
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeTruthy()
    await goTo('#/trip/guide')
    expect(screen.getByRole('heading', { level: 1, name: 'Trip planner user guide' })).toBeTruthy()
    await goTo('#/menu/guide')
    expect(screen.getByRole('heading', { level: 1, name: 'Menu planner user guide' })).toBeTruthy()
    await goTo('#/exercise/guide')
    expect(screen.getByRole('heading', { level: 1, name: 'Exercise planner user guide' })).toBeTruthy()
  })
  it('trip-props', async () => {
    window.localStorage.setItem('apps:planner.json', JSON.stringify({ version: 1, lists: [], tasks: [], areas: [], plans: [], settings: { extras: false } }))
    render(<App />)
    await goTo('#/trip/new')
    await waitFor(() => expect(screen.getByLabelText('Trip name')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('Trip name'), 'Bath')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2030-05-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    await waitFor(() => expect(window.localStorage.getItem('apps:trip.json') ?? '').toContain('Bath'))
    expect(window.localStorage.getItem('apps:planner.json') ?? '').not.toContain('Bath')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/trip\/trip\//))
    await goTo('#/trip/settings')
    await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy()
  })
  it('menu-props', async () => {
    window.localStorage.setItem('apps:trip.json', JSON.stringify({ version: 1, trips: [], bookings: [], todos: [] }))
    render(<App />)
    await goTo('#/menu/meals')
    await waitFor(() => expect(screen.getByLabelText('New meal')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('New meal'), 'Pumpkin soup')
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }))
    await waitFor(() => expect(window.localStorage.getItem('apps:menu.json') ?? '').toContain('Pumpkin soup'))
    expect(window.localStorage.getItem('apps:trip.json') ?? '').not.toContain('Pumpkin soup')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/menu\/meal\//))
    await goTo('#/menu/settings')
    await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy()
  })
  it('exercise-props', async () => {
    window.localStorage.setItem('apps:menu.json', JSON.stringify({ version: 1, meals: [], weeks: [] }))
    render(<App />)
    await goTo('#/exercise/plans')
    await waitFor(() => expect(screen.getByLabelText('New plan')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('New plan'), 'Gentle mornings')
    await userEvent.click(screen.getByRole('button', { name: 'Make plan' }))
    await waitFor(() => expect(window.localStorage.getItem('apps:exercise.json') ?? '').toContain('Gentle mornings'))
    expect(window.localStorage.getItem('apps:menu.json') ?? '').not.toContain('Gentle mornings')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/exercise\/plans\/.+/))
    await goTo('#/exercise/settings')
    await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy()
  })
  it('title', async () => {
    render(<App />)
    expect(document.title).toBe('Apps')
    await goTo('#/planner/my-day')
    expect(document.title).toBe('Planner')
    await goTo('#/privacy')
    expect(document.title).toBe('Privacy')
    await goTo('#/changes')
    expect(document.title).toBe('What changed')
    await goTo('#/ai-usage')
    expect(document.title).toBe('AI usage')
    await goTo('#/trip')
    expect(document.title).toBe('Trip planner')
    await goTo('#/menu')
    expect(document.title).toBe('Menu planner')
    await goTo('#/exercise')
    expect(document.title).toBe('Exercise planner')
    expect(document.head.querySelector('link[rel="manifest"]')?.getAttribute('href')).toBe('./manifest-exercise.webmanifest')
    await goTo('#/install')
    expect(document.title).toBe('Install as an app')
    expect(screen.getByRole('heading', { level: 1, name: 'Install as an app' })).toBeTruthy()
    expect(document.head.querySelector('link[rel="manifest"]')?.getAttribute('href')).toBe('./manifest.webmanifest')
  })
  it('update', async () => {
    const update = vi.fn(() => Promise.resolve())
    let needRefresh: (() => void) | undefined
    startUpdates((options) => { needRefresh = options.onNeedRefresh; return update })
    try {
      render(<App />)
      expect(screen.queryByText(UPDATE_READY)).toBeNull()
      act(() => { needRefresh?.() })
      const notice = screen.getByText(UPDATE_READY).closest('div[role="status"].notice')
      expect(notice).toBeTruthy()
      fireEvent.click(within(notice as HTMLElement).getByRole('button', { name: 'Reload' }))
      expect(update).toHaveBeenCalledWith(true)
    } finally {
      resetUpdates()
    }
  })
  it('store', async () => {
    render(<App />)
    await goTo('#/planner/my-day')
    await waitFor(() => expect(screen.getByLabelText('Add a task')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('Add a task'), 'Water plants{Enter}')
    await waitFor(() => expect(window.localStorage.getItem('apps:planner.json') ?? '').toContain('Water plants'))
    await goTo('#/planner/settings')
    expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Use a folder' })).toBeNull()
  })
  it('drive', async () => {
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    try {
      render(<App />)
      await goTo('#/trip/settings')
      await userEvent.click(await screen.findByRole('button', { name: 'Use Google Drive' }))
      const url = new URL(to.mock.calls[0][0])
      expect(url.origin + url.pathname).toBe(GOOGLE_SIGN_IN)
      expect(url.searchParams.get('client_id')).toBe(GOOGLE_CLIENT_ID)
      expect(url.searchParams.get('redirect_uri')).toBe(window.location.origin + window.location.pathname)
      expect(url.searchParams.get('response_type')).toBe('token')
      expect(url.searchParams.get('scope')).toBe('https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.appdata')
      expect(SIGN_IN_SCOPE).toBe(url.searchParams.get('scope'))
      expect(url.searchParams.get('state')).toBe('#/trip/settings')
    } finally {
      to.mockRestore()
    }
  })
  it('drive-shown', async () => {
    expect(GOOGLE_CLIENT_ID).toMatch(/\.apps\.googleusercontent\.com$/)
    render(<App />)
    await goTo('#/planner/settings')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy())
  })
  it('sign-in-reply', async () => {
    const asked = fakeDrive({ 'trip.json': '' })
    window.location.hash = '#access_token=fake-token&token_type=Bearer&expires_in=3599&state=%23%2Ftrip%2Fsettings'
    render(<App />)
    expect(window.location.hash).toBe('#/trip/settings')
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBe('drive')
    expect(window.localStorage.getItem('apps:' + SIGN_IN_ITEM)).toContain('fake-token')
    await waitFor(() => expect(screen.getByText('Google Drive', { selector: 'strong' })).toBeTruthy())
    await waitFor(() => expect(asked.some((a) => a.auth === 'Bearer fake-token' && decodeURIComponent(a.url).includes("name='trip.json'"))).toBe(true))
    vi.unstubAllGlobals()
  })
  it('sign-in-failed', async () => {
    window.location.hash = '#error=access_denied&state=%23%2Ftrip%2Fsettings'
    render(<App />)
    expect(window.location.hash).toBe('#/trip/settings')
    expect(document.querySelector('div.notice[role="status"] p')?.textContent).toBe(DRIVE_SIGN_IN_FAILED)
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBeNull()
    await waitFor(() => expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy())
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(document.querySelector('div.notice')).toBeNull()
    expect(document.activeElement).toBe(document.getElementById('main'))
  })
  it('drive-store', async () => {
    const asked = fakeDrive()
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
    saveSignIn(window.localStorage, 'apps:', 'kept-token', Date.now() + 3_000_000)
    render(<App />)
    await goTo('#/trip/settings')
    await waitFor(() => expect(screen.getByText('Google Drive', { selector: 'strong' })).toBeTruthy())
    await waitFor(() => expect(asked.some((a) => a.auth === 'Bearer kept-token')).toBe(true))
    expect(screen.queryByRole('alert')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBeNull()
    vi.unstubAllGlobals()
  })
  it('drive-first-move', async () => {
    const asked = fakeDrive()
    const kept = JSON.stringify({ version: 1, trips: [], items: [] })
    window.localStorage.setItem('apps:trip.json', kept)
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
    saveSignIn(window.localStorage, 'apps:', 'kept-token', Date.now() + 3_000_000)
    render(<App />)
    await goTo('#/trip')
    await waitFor(() => expect(asked.some((a) => a.url.includes('upload') || a.url.endsWith('/files'))).toBe(true))
    expect(window.localStorage.getItem('apps:trip.json')).toBe(kept)
    vi.unstubAllGlobals()
  })
  it('folder-kept', async () => {
    const files: Record<string, string> = {}
    const folder = fakeFolder('OneDrive', files)
    vi.stubGlobal('indexedDB', fakeIdb())
    vi.stubGlobal('showDirectoryPicker', async () => folder)
    try {
      render(<App />)
      await goTo('#/planner/settings')
      await userEvent.click(await screen.findByRole('button', { name: 'Use a folder' }))
      await waitFor(() => expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBe('folder'))
      await goTo('#/planner/my-day')
      await userEvent.type(await screen.findByLabelText('Add a task'), 'Water plants{Enter}')
      await waitFor(() => expect(files['planner.json'] ?? '').toContain('Water plants'))
      cleanup()
      render(<App />)
      await goTo('#/planner/my-day')
      expect(await screen.findByText('Water plants')).toBeTruthy()
      expect(screen.queryByText(FOLDER_REOPEN)).toBeNull()
      cleanup()
      folder.permission = 'prompt'
      render(<App />)
      await goTo('#/planner/my-day')
      const alert = await screen.findByText(FOLDER_REOPEN)
      expect(alert.closest('[role="alert"]')?.className).toBe('notice')
      expect(window.localStorage.getItem('apps:planner.json')).toBeNull()
      folder.permission = 'granted'
      await userEvent.click(screen.getByRole('button', { name: 'Open the folder' }))
      expect(await screen.findByText('Water plants')).toBeTruthy()
      expect(folder.asked).toBe(1)
      await waitFor(() => expect(screen.queryByText(FOLDER_REOPEN)).toBeNull())
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('folder-settings-kept: settings and a renamed first list survive a new device, and opening the folder again', async () => {
    const before = JSON.stringify({ version: 1,
        lists: [{ id: 'tasks', name: 'Chores', areaId: null, updatedAt: '2026-01-01T00:00:00.000Z' }],
        tasks: [{ id: 't1', listId: 'tasks', title: 'Water plants', done: false, updatedAt: '2026-01-01T00:00:00.000Z' }],
        areas: [], plans: [], settings: { extras: true, moveButtons: true, layouts: [{ id: 'l1', name: 'Short', fields: [] }] } })
    const files: Record<string, string> = { 'planner.json': before }
    const folder = fakeFolder('OneDrive', files)
    vi.stubGlobal('indexedDB', fakeIdb())
    vi.stubGlobal('showDirectoryPicker', async () => folder)
    const kept = async () => {
      await screen.findByText('Water plants')
      await waitFor(() => expect(files['planner.json']).not.toBe(before))
      const d = JSON.parse(files['planner.json']) as { settings: object; lists: { name: string }[] }
      expect(d.settings).toMatchObject({ extras: true, moveButtons: true, layouts: [{ id: 'l1', name: 'Short', fields: [] }] })
      expect(d.lists.map((l) => l.name)).toEqual(['Chores'])
    }
    try {
      render(<App />)
      await goTo('#/planner/settings')
      await userEvent.click(await screen.findByRole('button', { name: 'Use a folder' }))
      await goTo('#/planner/list/tasks')
      await kept()
      cleanup()
      files['planner.json'] = before
      folder.permission = 'prompt'
      render(<App />)
      await goTo('#/planner/list/tasks')
      await screen.findByText(FOLDER_REOPEN)
      folder.permission = 'granted'
      await userEvent.click(screen.getByRole('button', { name: 'Open the folder' }))
      await kept()
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('reconnect', async () => {
    const asked = fakeDrive()
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    try {
      window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
      saveSignIn(window.localStorage, 'apps:', 'old-token', Date.now() - 1000)
      render(<App />)
      await goTo('#/trip')
      const alert = await screen.findByText(DRIVE_RECONNECT)
      expect(alert.closest('[role="alert"]')?.className).toBe('notice')
      expect(asked.some((a) => a.auth === 'Bearer old-token')).toBe(false)
      await userEvent.click(screen.getByRole('button', { name: 'Reconnect Google Drive' }))
      expect(new URL(to.mock.calls[0][0]).searchParams.get('state')).toBe('#/trip')
    } finally {
      to.mockRestore()
      vi.unstubAllGlobals()
    }
  })
  it('gemini-key', async () => {
    render(<App />)
    await goTo('#/planner/settings')
    await waitFor(() => expect(screen.getByLabelText('Your Gemini key')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('Your Gemini key'), 'made-up-key')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(window.localStorage.getItem(GEMINI_KEY)).toBe('made-up-key')
    await userEvent.click(screen.getByRole('button', { name: 'Remove key' }))
    expect(window.localStorage.getItem(GEMINI_KEY)).toBeNull()
  })
  it('drive-key', async () => {
    const onDrive = () => {
      window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
      saveSignIn(window.localStorage, 'apps:', 'kept-token', Date.now() + 3_000_000)
    }
    try {
      // A key kept in Drive fills an empty browser, from the hidden app data folder.
      let drive = fakeSettingsDrive(JSON.stringify({ geminiApiKey: 'made-up-drive-key', fromAnotherApp: 1 }))
      onDrive()
      render(<App />)
      await goTo('#/planner/settings')
      await waitFor(() => expect(window.localStorage.getItem(GEMINI_KEY)).toBe('made-up-drive-key'))
      expect(await screen.findByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
      expect(SETTINGS_FILE).toBe('settings.json')
      expect(drive.sent.find((s) => s.url.includes('spaces=appDataFolder'))?.url).toContain(encodeURIComponent("name='settings.json'"))
      // Remove key clears Drive's copy too; other settings stay.
      await userEvent.click(screen.getByRole('button', { name: 'Remove key' }))
      await waitFor(() => expect('geminiApiKey' in drive.saved()).toBe(false))
      expect(drive.saved().fromAnotherApp).toBe(1)
      // Saving a key in Settings saves it to Drive.
      await userEvent.type(screen.getByLabelText('Your Gemini key'), 'made-up-new-key')
      await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
      await waitFor(() => expect(drive.saved().geminiApiKey).toBe('made-up-new-key'))
      cleanup()

      // A key in this browser fills an empty Drive, as a new file in the app data folder.
      window.localStorage.clear()
      drive = fakeSettingsDrive(null)
      onDrive()
      window.localStorage.setItem(GEMINI_KEY, 'made-up-browser-key')
      render(<App />)
      await waitFor(() => expect(drive.saved().geminiApiKey).toBe('made-up-browser-key'))
      expect(drive.sent.some((s) => s.method === 'POST' && s.body.includes('"parents":["appDataFolder"]'))).toBe(true)
      cleanup()

      // Not on Drive: the key stays in this browser only.
      window.localStorage.clear()
      drive = fakeSettingsDrive(null)
      render(<App />)
      await goTo('#/planner/settings')
      await userEvent.type(await screen.findByLabelText('Your Gemini key'), 'made-up-key')
      await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
      expect(window.localStorage.getItem(GEMINI_KEY)).toBe('made-up-key')
      expect(drive.sent.some((s) => s.url.includes('appDataFolder'))).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('dev-key', async () => {
    vi.stubEnv('VITE_GEMINI_TEST_KEY', 'made-up-dev-key')
    try {
      expect(devGeminiKey()).toBe('made-up-dev-key')
      render(<App />)
      await goTo('#/planner/settings')
      await waitFor(() => expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy())
      expect(window.localStorage.getItem(GEMINI_KEY)).toBeNull()
      vi.stubEnv('DEV', false)
      expect(devGeminiKey()).toBe('')
      vi.stubEnv('DEV', true)
      vi.stubEnv('VITE_GEMINI_TEST_KEY', '')
      expect(devGeminiKey()).toBe('')
    } finally {
      vi.unstubAllEnvs()
    }
  })
  it('props', async () => {
    render(<App />)
    await goTo('#/planner/for-ai')
    await waitFor(() => expect(within(screen.getByRole('main')).getByRole('link', { name: 'My Day' }).getAttribute('href')).toBe(window.location.origin + window.location.pathname + '#/planner/my-day'))
  })
  it('test-banner', async () => {
    expect(GEMINI_KEY).toBe('apps:gemini-key')
    render(<App />)
    expect(document.querySelector('.edition-banner')).toBeNull()
  })
  it('test-edition', async () => {
    vi.stubEnv('VITE_EDITION', 'test')
    vi.resetModules()
    const fresh = await import('../src/App.tsx')
    try {
      expect(fresh.GEMINI_KEY).toBe('apps-test:gemini-key')
      render(<fresh.App />)
      expect(document.querySelector('p.edition-banner')?.textContent).toBe('Test version. What you save here is kept apart from the main version.')
      expect(document.title).toBe('Test version - Apps')
      await goTo('#/trip/new')
      await waitFor(() => expect(screen.getByLabelText('Trip name')).toBeTruthy())
      await userEvent.type(screen.getByLabelText('Trip name'), 'Bath')
      fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2030-05-01' } })
      await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
      await waitFor(() => expect(window.localStorage.getItem('apps-test:trip.json') ?? '').toContain('Bath'))
      expect(window.localStorage.getItem('apps:trip.json')).toBeNull()
      cleanup()
      const asked = fakeDrive()
      window.localStorage.setItem('apps-test:' + STORAGE_ITEM, 'drive')
      saveSignIn(window.localStorage, 'apps-test:', 'test-token', Date.now() + 3_000_000)
      render(<fresh.App />)
      await waitFor(() => expect(asked.some((a) => decodeURIComponent(a.url).includes("name='test-trip.json'"))).toBe(true))
      expect(asked.some((a) => decodeURIComponent(a.url).includes("name='trip.json'"))).toBe(false)
      vi.unstubAllGlobals()
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
  it('version', async () => {
    vi.stubEnv('VITE_APP_VERSION', '412 (abc1234)')
    vi.stubEnv('VITE_BUILT_AT', new Date(2026, 11, 12, 20, 40).toISOString())
    try {
      const { container } = render(<App />)
      await goTo('#/exercise')
      const line = container.querySelector('p.app-version')
      const expected = versionParts(currentVersions(RELEASES, false), 'exercise').join(' · ')
      expect(expected).toMatch(/Platform \d+\.\d+\.\d+$/)
      expect(line?.textContent).toBe(expected + ' · build 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm · What changed · Install · AI usage')
      expect(line?.querySelector('a[href="#/install"]')?.textContent).toBe('Install')
      expect(line?.querySelector('a')?.getAttribute('href')).toBe('#/changes')
      expect(container.lastElementChild).toBe(line)
      await goTo('#/')
      expect(container.lastElementChild?.className).toBe('app-version')
      expect(container.lastElementChild?.textContent).toBe('Platform ' + currentVersions(RELEASES, false).platform + ' · build 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm · What changed · Install · AI usage')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
