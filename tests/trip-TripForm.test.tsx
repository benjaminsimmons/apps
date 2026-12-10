// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TripForm, type TripFormProps } from '../src/trip/TripForm.tsx'

const props = (extra: Partial<TripFormProps> = {}): TripFormProps => ({
  idPrefix: 'new-trip', name: '', start: '', end: '', submitLabel: 'Make trip', onSave: vi.fn(() => true), ...extra,
})
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value

describe('TripForm', () => {
  it('form', () => {
    const { container } = render(<TripForm {...props()} />)
    const form = container.querySelector('form.trip-form')
    expect(form?.querySelectorAll('div.field')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Make trip' }).getAttribute('type')).toBe('submit')
  })
  it('fields', () => {
    render(<TripForm {...props({ idPrefix: 'edit', name: 'Lisbon', start: '2027-01-22', end: '2027-01-25' })} />)
    expect(screen.getByLabelText('Trip name').id).toBe('edit-name')
    expect((screen.getByLabelText('First day') as HTMLInputElement).type).toBe('date')
    expect(screen.getByLabelText('Last day').id).toBe('edit-end')
    expect([value('Trip name'), value('First day'), value('Last day')]).toEqual(['Lisbon', '2027-01-22', '2027-01-25'])
    expect(screen.getByLabelText('Trip name').hasAttribute('required')).toBe(false)
  })
  it('start-moves-end', () => {
    render(<TripForm {...props()} />)
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-01-22' } })
    expect(value('Last day')).toBe('2027-01-22')
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2027-01-25' } })
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-01-23' } })
    expect(value('Last day')).toBe('2027-01-25')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-02-01' } })
    expect(value('Last day')).toBe('2027-02-01')
  })
  it('save', async () => {
    const p = props()
    render(<TripForm {...p} />)
    await userEvent.type(screen.getByLabelText('Trip name'), 'Lisbon')
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2027-01-22' } })
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2027-01-25' } })
    await userEvent.click(screen.getByRole('button', { name: 'Make trip' }))
    expect(p.onSave).toHaveBeenCalledWith('Lisbon', '2027-01-22', '2027-01-25')
  })
})
