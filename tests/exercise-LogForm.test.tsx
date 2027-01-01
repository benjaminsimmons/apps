// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LogForm, type LogFormProps } from '../src/exercise/LogForm.tsx'
import type { LogInput } from '../src/exercise/log.ts'

const props = (extra: Partial<LogFormProps> = {}): LogFormProps => ({
  idPrefix: 'log-curl', exerciseId: 'curl', measures: ['reps', 'kilograms'], start: [['10', '5'], ['10', '']], date: '2027-01-04',
  submitLabel: 'Save sets', onSave: vi.fn((): boolean => true), onCancel: vi.fn(), ...extra,
})
const box = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement

describe('LogForm', () => {
  it('form', () => {
    const { container } = render(<LogForm {...props()} />)
    const form = container.querySelector('form.log-form')
    expect(Array.from(form?.children ?? []).map((e) => e.tagName + '.' + e.className)).toEqual(['DIV.field', 'FIELDSET.log-set', 'FIELDSET.log-set', 'DIV.log-buttons'])
    const date = screen.getByLabelText('Date') as HTMLInputElement
    expect(date.id).toBe('log-curl-date')
    expect(date.type).toBe('date')
    expect(date.value).toBe('2027-01-04')
  })
  it('rows', () => {
    const { container, unmount } = render(<LogForm {...props()} />)
    expect(Array.from(container.querySelectorAll('legend')).map((l) => l.textContent)).toEqual(['Set 1', 'Set 2'])
    expect(screen.getAllByLabelText('Reps').map((e) => e.id)).toEqual(['log-curl-0-reps', 'log-curl-1-reps'])
    expect(screen.getAllByLabelText('Kilograms').map((e) => (e as HTMLInputElement).value)).toEqual(['5', ''])
    expect(box('log-curl-0-reps').getAttribute('inputmode')).toBe('decimal')
    expect(box('log-curl-0-reps').type).toBe('text')
    expect(container.querySelector('[required]')).toBeNull()
    expect(container.querySelector('.hint')).toBeNull()
    unmount()
    render(<LogForm {...props({ measures: ['seconds'], start: [] })} />)
    expect(screen.getAllByLabelText('Seconds').map((e) => (e as HTMLInputElement).value)).toEqual([''])
    expect(screen.getByText('For minutes, type the seconds: 10 minutes is 600.').className).toBe('hint')
  })
  it('buttons', () => {
    const { container, unmount } = render(<LogForm {...props()} />)
    const buttons = Array.from(container.querySelectorAll('.log-buttons > button'))
    expect(buttons.map((b) => [b.textContent, b.getAttribute('type'), b.className])).toEqual([
      ['Add a set', 'button', 'secondary'], ['Remove last set', 'button', 'secondary'], ['Save sets', 'submit', ''], ['Cancel', 'button', 'secondary'],
    ])
    unmount()
    render(<LogForm {...props({ start: [['10', '5']], onCancel: null })} />)
    expect(screen.queryByRole('button', { name: 'Remove last set' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
  })
  it('add-set', async () => {
    const onCancel = vi.fn()
    render(<LogForm {...props({ start: [['10', '5']], onCancel })} />)
    await userEvent.clear(box('log-curl-0-reps'))
    await userEvent.type(box('log-curl-0-reps'), '12')
    await userEvent.click(screen.getByRole('button', { name: 'Add a set' }))
    expect(box('log-curl-1-reps').value).toBe('12')
    expect(box('log-curl-1-kilograms').value).toBe('5')
    await userEvent.click(screen.getByRole('button', { name: 'Remove last set' }))
    expect(box('log-curl-1-reps')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
  it('save', async () => {
    const onSave = vi.fn((): boolean => true)
    render(<LogForm {...props({ onSave })} />)
    await userEvent.type(box('log-curl-1-kilograms'), '2,5')
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2027-01-03' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(onSave).toHaveBeenCalledWith({ date: '2027-01-03', exerciseId: 'curl', sets: [{ reps: 10, kilograms: 5 }, { reps: 10, kilograms: 2.5 }] })
    await userEvent.clear(box('log-curl-0-reps'))
    await userEvent.type(box('log-curl-0-reps'), 'lots')
    await userEvent.clear(box('log-curl-0-kilograms'))
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    const sent = (onSave.mock.calls[1] as unknown as [LogInput])[0]
    expect(Number.isNaN(sent.sets[0].reps)).toBe(true)
    expect(sent.sets[0].kilograms).toBeUndefined()
  })
  it('reset', async () => {
    const { unmount } = render(<LogForm {...props({ onSave: vi.fn((): boolean => true) })} />)
    await userEvent.type(box('log-curl-1-kilograms'), '6')
    await userEvent.click(screen.getByRole('button', { name: 'Add a set' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(screen.getAllByLabelText('Reps')).toHaveLength(2)
    expect(box('log-curl-1-kilograms').value).toBe('')
    unmount()
    render(<LogForm {...props({ onSave: vi.fn((): boolean => false) })} />)
    await userEvent.type(box('log-curl-1-kilograms'), '6')
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(box('log-curl-1-kilograms').value).toBe('6')
  })
})
