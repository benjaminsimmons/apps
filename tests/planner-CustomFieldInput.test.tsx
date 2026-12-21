// @vitest-environment jsdom
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CustomFieldInput } from '../src/planner/CustomFieldInput.tsx'
import type { CustomField, CustomValue, FieldType } from '../src/planner/types.ts'
import { T0 } from './planner-fixtures.ts'

const field = (type: FieldType, options?: string[]): CustomField => ({ id: 'f1', name: 'Extra', type, options, updatedAt: T0.toISOString() })
function Box({ type, saved, options, onText }: { type: FieldType; saved?: CustomValue; options?: string[]; onText?: (t: string) => void }) {
  const [typed, setTyped] = useState<string | undefined>(undefined)
  return <CustomFieldInput field={field(type, options)} saved={saved} typed={typed} onChange={(t) => { setTyped(t); onText?.(t) }} />
}

describe('CustomFieldInput', () => {
  it('text-and-number: a labelled box that shows the saved value', async () => {
    const { unmount } = render(<Box type="text" saved="Acme" />)
    const box = screen.getByLabelText('Extra') as HTMLInputElement
    expect([box.id, box.type, box.value]).toEqual(['detail-custom-f1', 'text', 'Acme'])
    await userEvent.type(box, ' Ltd')
    expect(box.value).toBe('Acme Ltd')
    unmount()
    render(<Box type="number" saved={12.5} />)
    const number = screen.getByLabelText('Extra') as HTMLInputElement
    expect([number.inputMode, number.value]).toEqual(['decimal', '12.5'])
    await userEvent.clear(number)
    expect(number.value).toBe('')
  })
  it('date: a date box with a Clear button', async () => {
    render(<Box type="date" saved="2027-03-04" />)
    const box = screen.getByLabelText('Extra') as HTMLInputElement
    expect([box.type, box.value]).toEqual(['date', '2027-03-04'])
    await userEvent.click(screen.getByRole('button', { name: 'Clear Extra' }))
    expect(box.value).toBe('')
  })
  it('drop-down: its options, with a removed one still there while the task has it', () => {
    render(<Box type="choice" saved="Gone" options={['Acme', 'Coles']} />)
    const box = screen.getByLabelText('Extra') as HTMLSelectElement
    expect(box.value).toBe('Gone')
    expect(Array.from(box.options).map((o) => [o.value, o.textContent])).toEqual([['', 'Not set'], ['Gone', 'Gone'], ['Acme', 'Acme'], ['Coles', 'Coles']])
  })
  it('check-box', async () => {
    const texts: string[] = []
    render(<Box type="check" saved={true} onText={(t) => texts.push(t)} />)
    const box = screen.getByRole('checkbox', { name: 'Extra' }) as HTMLInputElement
    expect(box.checked).toBe(true)
    await userEvent.click(box)
    expect(box.checked).toBe(false)
    await userEvent.click(box)
    expect(texts).toEqual(['', 'yes'])
  })
  it('attachment: Task details shows a labelled file box', () => {
    render(<CustomFieldInput field={{ ...field('text'), type: 'attachment', name: 'Files' }} saved={undefined} typed={undefined} onChange={() => undefined} />)
    const box = screen.getByLabelText('Files') as HTMLInputElement
    expect([box.id, box.type]).toEqual(['detail-custom-f1', 'file'])
  })
})
