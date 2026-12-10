// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App, DRIVE_NOT_READY, GEMINI_KEY } from '../src/App.tsx'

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
  })
  it('title', async () => {
    render(<App />)
    expect(document.title).toBe('Apps')
    await goTo('#/planner/my-day')
    expect(document.title).toBe('Planner')
    await goTo('#/privacy')
    expect(document.title).toBe('Privacy')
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
    render(<App />)
    await goTo('#/planner/settings')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Use Google Drive' })).toBeTruthy())
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    expect(document.querySelector('.notice p')?.textContent).toBe(DRIVE_NOT_READY)
    expect(screen.getByRole('status').textContent).toContain(DRIVE_NOT_READY)
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(document.querySelector('.notice')).toBeNull()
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
})
