// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AcceptShareView, SharePanel, syncTime } from '../src/shared/SharePanel.tsx'
import { emptySharing, type Sharing, type SharingApi } from '../src/shared/sharing.ts'

// Made-up people; the sharing calls are fakes.
const THEM = 'them@example.com'
const BOTH: Sharing = { partners: [{ email: THEM, file: 'menu.json', fileId: 'F' }], sharedWith: [{ email: THEM, file: 'menu.json' }] }

function fakeApi(start: Sharing = emptySharing()): SharingApi & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    load: vi.fn(() => { calls.push('load'); return Promise.resolve(start) }),
    share: vi.fn((email: string) => { calls.push('share ' + email); return !email.startsWith('bad') ? Promise.resolve({ partners: [], sharedWith: [{ email, file: 'menu.json' }] }) : Promise.reject(new Error('Not an address.')) }),
    accept: vi.fn((id: string, from: string) => { calls.push('accept ' + id + ' from ' + from); return Promise.resolve(BOTH) }),
    stop: vi.fn((email: string) => { calls.push('stop ' + email); return Promise.resolve(emptySharing()) }),
    dismiss: vi.fn((email: string) => { calls.push('dismiss ' + email); return Promise.resolve(emptySharing()) }),
    others: vi.fn(() => Promise.resolve([])),
  }
}

describe('SharePanel', () => {
  it('panel-no-drive', () => {
    const { container } = render(<SharePanel appName="Menu planner" sharing={null} syncedAt={null} onSyncNow={() => undefined} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Share with someone' }).id).toBe('share-title')
    expect(container.textContent).toContain('Sharing works through Google Drive. Choose Google Drive above, then come back here.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('panel-intro and panel-lists: loads once, nothing shared yet shows no lists or Sync now', async () => {
    const api = fakeApi()
    const { container } = render(<SharePanel appName="Menu planner" sharing={api} syncedAt={null} onSyncNow={() => undefined} />)
    expect(container.textContent).toContain('They can see everything in your Menu planner, but never change your file. Your changes and theirs are merged, and the most recent change wins. If you stop sharing later, what they already have stays with them.')
    await waitFor(() => expect(api.calls).toEqual(['load']))
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sync now' })).toBeNull()
  })

  it('panel-form: shares, clears the address and lists the person', async () => {
    const api = fakeApi()
    render(<SharePanel appName="Menu planner" sharing={api} syncedAt={null} onSyncNow={() => undefined} />)
    const input = screen.getByLabelText('Their Google address')
    expect(input.getAttribute('type')).toBe('email')
    await userEvent.type(input, ' them@example.com ')
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Shared with them@example.com. Google has emailed them a link.')
    expect(api.calls).toContain('share them@example.com')
    expect((input as HTMLInputElement).value).toBe('')
    expect(screen.getByRole('heading', { level: 3, name: 'Shared with' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Stop sharing with them@example.com' })).toBeTruthy()
  })

  it('panel-form: a failure shows its message', async () => {
    const api = fakeApi()
    render(<SharePanel appName="Menu planner" sharing={api} syncedAt={null} onSyncNow={() => undefined} />)
    const input = screen.getByLabelText('Their Google address')
    // The browser checks the address's form before submitting, so the fake refuses a well-formed one.
    await userEvent.type(input, 'bad@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Not an address.')
  })

  it('panel-lists, panel-sync and stop sharing', async () => {
    const api = fakeApi(BOTH)
    const onSyncNow = vi.fn()
    const { container } = render(<SharePanel appName="Menu planner" sharing={api} syncedAt={new Date(2026, 11, 13, 9, 5)} onSyncNow={onSyncNow} />)
    expect(await screen.findByRole('heading', { level: 3, name: 'You see changes from' })).toBeTruthy()
    expect(container.textContent).toContain('Last synced at 09:05')
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(onSyncNow).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing with them@example.com' }))
    expect((await screen.findByRole('status')).textContent).toBe('Stopped sharing with them@example.com. Their changes no longer come in here either.')
    expect(api.calls).toContain('stop them@example.com')
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('panel-form and panel-lists: says the call is running while Drive works, with every button disabled', async () => {
    const api = fakeApi(BOTH)
    let finish: (s: Sharing) => void = () => undefined
    api.stop = vi.fn(() => new Promise<Sharing>((resolve) => { finish = resolve }))
    render(<SharePanel appName="Menu planner" sharing={api} syncedAt={null} onSyncNow={() => undefined} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop sharing with them@example.com' }))
    expect(screen.getByRole('status').textContent).toBe('Stopping sharing with them@example.com. This takes a few seconds.')
    for (const b of screen.getAllByRole('button')) expect((b as HTMLButtonElement).disabled).toBe(true)
    finish(emptySharing())
    expect(await screen.findByText('Stopped sharing with them@example.com. Their changes no longer come in here either.')).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()

    let shared: (s: Sharing) => void = () => undefined
    api.share = vi.fn(() => new Promise<Sharing>((resolve) => { shared = resolve }))
    await userEvent.type(screen.getByLabelText('Their Google address'), 'them@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(screen.getByRole('status').textContent).toBe('Sharing with them@example.com. This takes a few seconds.')
    expect((screen.getByRole('button', { name: 'Share' }) as HTMLButtonElement).disabled).toBe(true)
    shared(BOTH)
    expect(await screen.findByText('Shared with them@example.com. Google has emailed them a link.')).toBeTruthy()
  })

  it('panel-ended: says who stopped sharing until OK is pressed', async () => {
    const api = fakeApi({ partners: [], sharedWith: [], ended: [{ email: THEM, file: 'menu.json' }] })
    const { container } = render(<SharePanel appName="Menu planner" sharing={api} syncedAt={null} onSyncNow={() => undefined} />)
    expect(await screen.findByText(/them@example.com stopped sharing their Menu planner, so sharing with them has ended\. What came in from them before stays here\./)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'OK, them@example.com stopped sharing' }))
    await waitFor(() => expect(api.calls).toContain('dismiss them@example.com'))
    await waitFor(() => expect(container.textContent).not.toContain('stopped sharing their'))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('panel-lists: loads again when changes are brought in, since that can end a share', async () => {
    const api = fakeApi(BOTH)
    const { rerender } = render(<SharePanel appName="Menu planner" sharing={api} syncedAt={new Date(2026, 11, 13, 9, 5)} onSyncNow={() => undefined} />)
    await waitFor(() => expect(api.calls).toEqual(['load']))
    rerender(<SharePanel appName="Menu planner" sharing={api} syncedAt={new Date(2026, 11, 13, 9, 6)} onSyncNow={() => undefined} />)
    await waitFor(() => expect(api.calls).toEqual(['load', 'load']))
  })

  it('sync-time', () => {
    expect(syncTime(new Date(2026, 11, 13, 9, 5))).toBe('09:05')
    expect(syncTime(new Date(2026, 11, 13, 21, 40))).toBe('21:40')
  })
})

describe('AcceptShareView', () => {
  it('accept-page and accept-no-drive', () => {
    const { container } = render(<AcceptShareView appName="Menu planner" sharing={null} fileId="F" from={THEM} onAccepted={() => undefined} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Accept a shared Menu planner' }).id).toBe('view-title')
    expect(container.textContent).toContain('To accept, choose Google Drive in Settings first, signed in with your own Google account, then open the link again.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('accept-no-file', () => {
    const { container } = render(<AcceptShareView appName="Menu planner" sharing={fakeApi()} fileId="" from={THEM} onAccepted={() => undefined} />)
    expect(container.textContent).toContain('This link is missing the shared file. Ask them to share it again.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('accept: names the sharer, accepts the file and reports back', async () => {
    const api = fakeApi()
    const onAccepted = vi.fn()
    const { container } = render(<AcceptShareView appName="Menu planner" sharing={api} fileId="F" from={THEM} onAccepted={onAccepted} />)
    expect(container.textContent).toContain('them@example.com is sharing their Menu planner with you. Press Accept, then choose the file Google shows you. Their changes then show up here. Everything in your Menu planner is shared back with them')
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(onAccepted).toHaveBeenCalledWith(BOTH))
    expect(api.calls).toEqual(['accept F from ' + THEM])
  })

  it('accept: an unnamed sharer is Someone, and a failure shows its message and lets them try again', async () => {
    const api = fakeApi()
    api.accept = vi.fn(() => Promise.reject(new Error('The shared file was not chosen.')))
    const { container } = render(<AcceptShareView appName="Menu planner" sharing={api} fileId="F" from="" onAccepted={() => undefined} />)
    expect(container.textContent).toContain('Someone is sharing their Menu planner with you.')
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect((await screen.findByRole('alert')).textContent).toBe('The shared file was not chosen.')
    expect(screen.getByRole('button', { name: 'Accept' })).toHaveProperty('disabled', false)
  })
})
