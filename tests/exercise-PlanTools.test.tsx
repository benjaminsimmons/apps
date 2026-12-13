// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlanTools, type PlanToolsProps } from '../src/exercise/PlanTools.tsx'
import { samplePlan } from './exercise-fixtures.ts'

const props = (extra: Partial<PlanToolsProps> = {}): PlanToolsProps => ({ plan: samplePlan(), onRename: vi.fn((): boolean => true), onCopy: vi.fn(), onDelete: vi.fn(), ...extra })

describe('PlanTools', () => {
  it('details', () => {
    const { container } = render(<PlanTools {...props()} />)
    expect(container.querySelector('details.list-tools > summary')?.textContent).toBe('Plan options')
  })
  it('rename', async () => {
    const p = props()
    const { container, unmount } = render(<PlanTools {...p} />)
    const box = screen.getByLabelText('Plan name') as HTMLInputElement
    expect(box.value).toBe('Gentle start')
    expect(container.querySelector('form.list-rename .field.grow #plan-name')).toBeTruthy()
    await userEvent.clear(box)
    await userEvent.type(box, 'Easy weeks')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(p.onRename).toHaveBeenCalledWith('Easy weeks')
    expect(screen.getByRole('status').textContent).toBe('Name saved.')
    unmount()
    render(<PlanTools {...props({ onRename: vi.fn((): boolean => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('copy', async () => {
    const p = props()
    const { container } = render(<PlanTools {...p} />)
    const copy = screen.getByRole('button', { name: 'Copy this plan' })
    expect(copy.className).toBe('secondary')
    expect(copy.getAttribute('type')).toBe('button')
    expect(copy.parentElement).toBe(container.querySelector('div.choices'))
    await userEvent.click(copy)
    expect(p.onCopy).toHaveBeenCalledTimes(1)
  })
  it('delete-confirm', async () => {
    const p = props()
    render(<PlanTools {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete plan' }))
    expect(screen.getByText('Delete this plan? Your logged sets are kept.')).toBeTruthy()
    expect(p.onDelete).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByText('Delete this plan? Your logged sets are kept.')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete plan' }))
    const yes = screen.getByRole('button', { name: 'Yes, delete this plan' })
    expect(yes.className).toBe('danger')
    expect(yes.getAttribute('type')).toBe('button')
    await userEvent.click(yes)
    expect(p.onDelete).toHaveBeenCalledTimes(1)
  })
})
