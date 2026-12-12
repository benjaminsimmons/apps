// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TypesView, type TypesViewProps } from '../src/exercise/TypesView.tsx'
import { liveTypes, typeUses } from '../src/exercise/views.ts'
import { sampleData } from './exercise-fixtures.ts'
import type { TypeInput } from '../src/exercise/library.ts'

const d = sampleData()
const props = (extra: Partial<TypesViewProps> = {}): TypesViewProps => ({
  types: liveTypes(d), usesOf: (id: string): number => (id === 'reps' ? 2 : id === 'hold' ? 1 : 0), onAdd: vi.fn((): boolean => true), onDelete: vi.fn(), ...extra,
})
const check = (label: string): HTMLInputElement => screen.getByLabelText(label) as HTMLInputElement

describe('TypesView', () => {
  it('heading', () => {
    render(<TypesView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Exercise types' }).id).toBe('view-title')
    expect(screen.getByText(/^A type says what you count for an exercise\./).className).toBe('subtitle')
  })
  it('list', () => {
    const { container, unmount } = render(<TypesView {...props()} />)
    const rows = Array.from(container.querySelectorAll('ul.type-list > li'))
    expect(rows.map((li) => li.querySelector('.name')?.textContent)).toEqual(['Hold', 'Strength', 'Walk', 'Weights'])
    expect(rows.map((li) => li.querySelector('.count')?.textContent)).toEqual(['seconds', 'reps', 'seconds, kilometres', 'reps, kilograms'])
    expect(typeUses(d, 'reps')).toBe(2)
    unmount()
    render(<TypesView {...props({ types: [] })} />)
    expect(screen.getByText('No types yet. Add one below.').className).toBe('empty')
  })
  it('delete', async () => {
    const onDelete = vi.fn()
    const { container } = render(<TypesView {...props({ onDelete })} />)
    const rows = Array.from(container.querySelectorAll('ul.type-list > li'))
    expect(rows[0].querySelector('.hint')?.textContent).toBe('Used by 1 exercise')
    expect(rows[1].querySelector('.hint')?.textContent).toBe('Used by 2 exercises')
    expect(rows[1].querySelector('button')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete Strength' })).toBeNull()
    const del = screen.getByRole('button', { name: 'Delete Walk' })
    expect([del.textContent, del.className, del.getAttribute('type')]).toEqual(['Delete', 'secondary', 'button'])
    await userEvent.click(del)
    expect(onDelete).toHaveBeenCalledWith('walk')
  })
  it('form', () => {
    const { container } = render(<TypesView {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Add a type' }).nextElementSibling).toBe(container.querySelector('form.type-form'))
    expect(screen.getByLabelText('Type name').id).toBe('type-name')
    expect(container.querySelector('fieldset.type-measures > legend')?.textContent).toBe('What it counts')
    const boxes = Array.from(container.querySelectorAll('fieldset.type-measures > div.check > input[type="checkbox"]'))
    expect(boxes.map((b) => b.id)).toEqual(['type-measure-reps', 'type-measure-seconds', 'type-measure-kilograms', 'type-measure-kilometres'])
    expect(check('Kilograms').checked).toBe(false)
    expect(screen.getByRole('button', { name: 'Add type' }).getAttribute('type')).toBe('submit')
  })
  it('add', async () => {
    const onAdd = vi.fn((input: TypeInput): boolean => input.name !== 'No')
    render(<TypesView {...props({ onAdd })} />)
    await userEvent.type(screen.getByLabelText('Type name'), 'Weighted hold')
    await userEvent.click(check('Kilograms'))
    await userEvent.click(check('Seconds'))
    await userEvent.click(screen.getByRole('button', { name: 'Add type' }))
    expect(onAdd).toHaveBeenLastCalledWith({ name: 'Weighted hold', measures: ['seconds', 'kilograms'] })
    expect((screen.getByLabelText('Type name') as HTMLInputElement).value).toBe('')
    expect(check('Seconds').checked).toBe(false)
    await userEvent.type(screen.getByLabelText('Type name'), 'No')
    await userEvent.click(check('Reps'))
    await userEvent.click(screen.getByRole('button', { name: 'Add type' }))
    expect((screen.getByLabelText('Type name') as HTMLInputElement).value).toBe('No')
    expect(check('Reps').checked).toBe(true)
  })
})
