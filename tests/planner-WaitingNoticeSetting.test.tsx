// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NOTIFY, WaitingNoticeSetting, type NoticePermission } from '../src/planner/WaitingNoticeSetting.tsx'

// "Planner: notify me when something new is waiting for me, while Planner is open".
const perm = (now: NotificationPermission | 'unsupported', answer: NotificationPermission = 'granted'): NoticePermission =>
  ({ current: () => now, ask: vi.fn(() => Promise.resolve(answer)) })

describe('WaitingNoticeSetting', () => {
  it('asks once, then says notifications are on', async () => {
    const p = perm('default')
    render(<WaitingNoticeSetting permission={p} />)
    await userEvent.click(screen.getByRole('button', { name: NOTIFY }))
    expect(p.ask).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Planner notifies you here when something new is waiting, while Planner is open.')).toBeTruthy()
  })

  it('says when the browser blocks them or cannot show them, with no button', () => {
    const { unmount } = render(<WaitingNoticeSetting permission={perm('denied')} />)
    expect(screen.getByText("Notifications from Planner are blocked in this browser's settings.")).toBeTruthy()
    unmount()
    render(<WaitingNoticeSetting permission={perm('unsupported')} />)
    expect(screen.getByText("This browser cannot show Planner's notifications.")).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
