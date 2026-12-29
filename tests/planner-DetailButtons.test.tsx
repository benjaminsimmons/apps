// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailButtons, type DetailButtonsProps } from '../src/planner/DetailButtons.tsx'

const props = (extra: Partial<DetailButtonsProps> = {}): DetailButtonsProps => ({
  changed: false, hasReminder: false, onCancel: vi.fn(), onClose: vi.fn(), onReminder: vi.fn(), onCalendar: vi.fn(), onDelete: vi.fn(), ...extra,
})
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('DetailButtons', () => {
  it('when: Cancel changes and Download reminder show only when there is something to cancel or download', () => {
    const p = props({ changed: true, hasReminder: true })
    const { rerender } = render(<DetailButtons {...p} />)
    click('Cancel changes')
    click('Close')
    click('Download reminder')
    expect([p.onCancel, p.onClose, p.onReminder].map((f) => vi.mocked(f).mock.calls.length)).toEqual([1, 1, 1])
    rerender(<DetailButtons {...props()} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Close', 'Delete task'])
  })
  it('delete-confirm', () => {
    const p = props()
    render(<DetailButtons {...p} />)
    click('Delete task')
    expect(screen.getByText('Delete this task? This cannot be undone.')).toBeTruthy()
    click('Keep it')
    click('Delete task')
    expect(p.onDelete).not.toHaveBeenCalled()
    click('Yes, delete this task')
    expect(p.onDelete).toHaveBeenCalledTimes(1)
  })
})
