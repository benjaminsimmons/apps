// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NOTIFY, WaitingNoticeSetting, type NoticePermission } from '../src/planner/WaitingNoticeSetting.tsx'

// "Planner: notify me when something new is waiting for me, while Planner is open".
const perm = (now: NotificationPermission | 'unsupported', answer: NotificationPermission = 'granted'): NoticePermission =>
  ({ current: () => now, ask: vi.fn(() => Promise.resolve(answer)), test: vi.fn(() => Promise.resolve('shown')) })

describe('WaitingNoticeSetting', () => {
  it('asks once, then says notifications are on', async () => {
    const p = perm('default')
    render(<WaitingNoticeSetting permission={p} />)
    await userEvent.click(screen.getByRole('button', { name: NOTIFY }))
    expect(p.ask).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('You are notified here when something new is waiting, while Planner or App Builder is open.')).toBeTruthy()
  })

  it('says when the browser blocks them or cannot show them, with no button', () => {
    const { unmount } = render(<WaitingNoticeSetting permission={perm('denied')} />)
    expect(screen.getByText("Notifications from Planner and App Builder are blocked in this browser's settings.")).toBeTruthy()
    unmount()
    render(<WaitingNoticeSetting permission={perm('unsupported')} />)
    expect(screen.getByText("This browser cannot show notifications.")).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('WaitingNoticeSetting test notification', () => {
  const on = (result: string): NoticePermission => ({ current: () => 'granted', ask: vi.fn(), test: vi.fn(() => Promise.resolve(result)) })

  it('sends one test notification and says the browser showed it', async () => {
    const p = on('shown')
    render(<WaitingNoticeSetting permission={p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Send a test notification' }))
    expect(p.test).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/^The browser showed the test notification\./)).toBeTruthy()
  })

  it('says what went wrong when the browser could not show it', async () => {
    render(<WaitingNoticeSetting permission={on('Illegal constructor')} />)
    await userEvent.click(screen.getByRole('button', { name: 'Send a test notification' }))
    expect(await screen.findByText('The browser could not show it: Illegal constructor')).toBeTruthy()
  })
})
