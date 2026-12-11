// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealTools, type MealToolsProps } from '../src/menu/MealTools.tsx'
import { sampleMeals } from './menu-fixtures.ts'

const props = (extra: Partial<MealToolsProps> = {}): MealToolsProps => ({ meal: sampleMeals()[0], onRename: vi.fn(() => true), onDelete: vi.fn(), ...extra })

describe('MealTools', () => {
  it('details', () => {
    const { container } = render(<MealTools {...props()} />)
    expect(container.querySelector('details.list-tools > summary')?.textContent).toBe('Meal options')
  })
  it('rename', async () => {
    const p = props()
    const { container, unmount } = render(<MealTools {...p} />)
    const box = screen.getByLabelText('Meal name') as HTMLInputElement
    expect(box.value).toBe('Spaghetti bolognese')
    expect(container.querySelector('form.list-rename .field.grow #meal-name')).toBeTruthy()
    await userEvent.clear(box)
    await userEvent.type(box, 'Spag bol')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(p.onRename).toHaveBeenCalledWith('Spag bol')
    expect(screen.getByRole('status').textContent).toBe('Name saved.')
    unmount()
    render(<MealTools {...props({ onRename: vi.fn(() => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('delete-confirm', async () => {
    const p = props()
    render(<MealTools {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete meal' }))
    expect(screen.getByText('Delete this meal? It is also taken out of this week.')).toBeTruthy()
    expect(p.onDelete).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByText('Delete this meal? It is also taken out of this week.')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete meal' }))
    const yes = screen.getByRole('button', { name: 'Yes, delete this meal' })
    expect(yes.className).toBe('danger')
    expect(yes.getAttribute('type')).toBe('button')
    await userEvent.click(yes)
    expect(p.onDelete).toHaveBeenCalledTimes(1)
  })
})
