// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CustomFieldsEditor } from '../src/planner/CustomFieldsEditor.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import { liveFields } from '../src/planner/customFields.ts'
import { sampleData, T0 } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const start = (): PlannerData => ({ ...sampleData(), fields: [
  { id: 's', name: 'Shop', type: 'choice', options: ['Acme', 'Coles'], updatedAt: T0.toISOString() },
  { id: 'c', name: 'Cost', type: 'number', updatedAt: T0.toISOString() },
] })
function Page({ from, onData }: { from: PlannerData; onData?: (d: PlannerData) => void }) {
  const { data, actions } = usePageData(from, onData)
  return <CustomFieldsEditor fields={liveFields(data)} onAdd={actions.addField} onEdit={actions.editField} onDelete={actions.deleteField} onOrder={actions.orderFields} />
}
const setup = (from = start()) => {
  const onData = vi.fn<(d: PlannerData) => void>()
  render(<Page from={from} onData={onData} />)
  return () => liveFields(onData.mock.lastCall![0])
}
const names = () => within(screen.getByRole('region', { name: 'Custom fields' })).queryAllByRole('listitem').map((li) => li.getAttribute('data-field'))

describe('CustomFieldsEditor', () => {
  it('none', () => {
    setup(sampleData())
    expect(screen.getByText('No custom fields yet.')).toBeTruthy()
  })
  it('add: a field with a name and a type; options are asked for only with a drop-down', async () => {
    const fields = setup(sampleData())
    await userEvent.type(screen.getByLabelText('New field'), 'Supplier')
    expect(screen.queryByLabelText('Options, one on each line')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    expect(fields()).toMatchObject([{ name: 'Supplier', type: 'text' }])
    expect((screen.getByLabelText('New field') as HTMLInputElement).value).toBe('')
    await userEvent.type(screen.getByLabelText('New field'), 'Shop')
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'Drop-down')
    await userEvent.type(screen.getByLabelText('Options, one on each line'), 'Acme{Enter}Coles')
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    expect(fields()[1]).toMatchObject({ name: 'Shop', type: 'choice', options: ['Acme', 'Coles'] })
  })
  it('refused: what was typed stays when the field cannot be added', async () => {
    render(<CustomFieldsEditor fields={[]} onAdd={() => false} onEdit={() => false} onDelete={() => false} onOrder={() => false} />)
    await userEvent.type(screen.getByLabelText('New field'), 'Title')
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    expect((screen.getByLabelText('New field') as HTMLInputElement).value).toBe('Title')
  })
  it('change: a new name and new options are saved together', async () => {
    const fields = setup()
    expect(screen.getByText('Drop-down', { selector: 'span' })).toBeTruthy()
    const name = screen.getByLabelText('Field name: Shop')
    await userEvent.clear(name)
    await userEvent.type(name, 'Store')
    await userEvent.type(screen.getByLabelText('Options for Shop, one on each line'), '{Enter}Aldi')
    await userEvent.click(screen.getByRole('button', { name: 'Save field: Shop' }))
    expect(fields()[0]).toMatchObject({ name: 'Store', options: ['Acme', 'Coles', 'Aldi'] })
    expect(screen.getByRole('status').textContent).toBe('Field saved.')
    expect(screen.queryByLabelText(/Options for Cost/)).toBeNull()
  })
  it('delete: asks first', async () => {
    const fields = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Delete field: Cost' }))
    expect(screen.getByText('Delete this field? Tasks stop showing it. What is in it stays in your file.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(names()).toEqual(['s', 'c'])
    await userEvent.click(screen.getByRole('button', { name: 'Delete field: Cost' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this field' }))
    expect(fields().map((f) => f.id)).toEqual(['s'])
  })
  it('order: by the arrows or by dragging', async () => {
    const fields = setup()
    expect(screen.queryByRole('button', { name: 'Move up: Shop' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Move down: Cost' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Move down: Shop' }))
    expect(fields().map((f) => f.id)).toEqual(['c', 's'])
    const [first, second] = screen.getAllByRole('listitem')
    fireEvent(second, createEvent.dragStart(second))
    fireEvent(first, createEvent.dragOver(first))
    fireEvent(first, createEvent.drop(first))
    expect(fields().map((f) => f.id)).toEqual(['s', 'c'])
  })
})
