// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App, DRIVE_NOT_READY, GEMINI_KEY, GOOGLE_CLIENT_ID } from '../src/App.tsx'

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
    await goTo('#/somewhere-else')
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeTruthy()
    await goTo('#/trip/guide')
    expect(screen.getByRole('heading', { level: 1, name: 'Trip planner user guide' })).toBeTruthy()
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
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
  })
  it('title', async () => {
    render(<App />)
    expect(document.title).toBe('Apps')
    await goTo('#/planner/my-day')
    expect(document.title).toBe('Planner')
    await goTo('#/privacy')
    expect(document.title).toBe('Privacy')
    await goTo('#/trip')
    expect(document.title).toBe('Trip planner')
  })
  it('store', async () => {
    render(<App />)
    await goTo('#/planner/my-day')
    await waitFor(() => expect(screen.getByLabelText('Add a task')).toBeTruthy())
    await userEvent.type(screen.getByLabelText('Add a task'), 'Water plants{Enter}')
    await waitFor(() => expect(window.localStorage.getItem('apps:planner.json') ?? '').toContain('Water plants'))
    await goTo('#/planner/settings')
    expect(screen.getByText('This browser', { selector: 'strong' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Use a folder on this computer' })).toBeNull()
  })
  it('drive', async () => {
    expect(DRIVE_NOT_READY).toContain('Google Drive is not ready yet')
  })
  it('drive-hidden', async () => {
    render(<App />)
    await goTo('#/planner/settings')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep in this browser' })).toBeTruthy())
    expect(GOOGLE_CLIENT_ID).toBe('')
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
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
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})
