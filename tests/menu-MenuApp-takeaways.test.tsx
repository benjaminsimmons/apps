// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { MenuApp, type MenuAppProps } from '../src/menu/MenuApp.tsx'

/** An empty browser store: the takeaways page needs no saved meals. */
const emptyStore: TextStore = { kind: 'browser', label: 'This browser', read: async () => null, write: async () => undefined }
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }
const props = (extra: Partial<MenuAppProps> = {}): MenuAppProps => ({
  store: emptyStore, route: parseHash('#/menu/takeaways'), canUseFolder: false, onUseBrowser: vi.fn(), onUseFolder: vi.fn(),
  onUseDrive: null, geminiKey: '', onGeminiKey: vi.fn(), go: vi.fn(), fetchFn: noFetch, clock: () => new Date(2027, 0, 3, 9, 0), listener: null, ...extra,
})
const loaded = (): Promise<void> => waitFor(() => expect(screen.queryByText('Loading your meals…')).toBeNull())

describe('MenuApp takeaways', () => {
  it('takeaways', async () => {
    const bodies: string[] = []
    const fetchFn: FetchLike = async (_url, init) => {
      bodies.push(String(init?.body ?? ''))
      return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text: '[{"name": "Spice House", "kind": "takeaway", "food": "Thai"}]' }] } }] }) }
    }
    render(<MenuApp {...props({ geminiKey: 'test-key', fetchFn })} />)
    await loaded()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Takeaways nearby')
    expect(screen.getByRole('link', { name: 'Takeaways nearby' }).getAttribute('aria-current')).toBe('page')
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(await screen.findByRole('heading', { level: 3, name: 'Spice House' })).toBeTruthy()
    expect(bodies).toHaveLength(1)
    expect(bodies[0]).toContain('Newtown')
  })
  it('takeaways-no-key', async () => {
    render(<MenuApp {...props()} />)
    await loaded()
    expect(screen.queryByRole('button', { name: 'Ask Gemini' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Where are you?'), 'Newtown')
    expect(screen.getByRole('link', { name: 'Search on Google Maps' }).getAttribute('href')).toContain('near%20Newtown')
  })
})
