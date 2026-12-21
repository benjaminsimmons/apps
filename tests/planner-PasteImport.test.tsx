// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasteImport } from '../src/planner/PasteImport.tsx'

describe('PasteImport', () => {
  it('section', () => {
    render(<PasteImport defaultList="Tasks" onImport={() => true} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Paste to import' }).id).toBe('paste-title')
    expect(screen.getByText('Paste one task per line, or rows copied from a spreadsheet with a header row: Title, List, Due, Notes, Important, Done, Steps.')).toBeTruthy()
    expect(screen.getByText('Put a task\'s steps in its Steps cell, separated by semicolons. Start a step with [x] to mark it done.')).toBeTruthy()
  })
  it('box', () => {
    render(<PasteImport defaultList="Tasks" onImport={() => true} />)
    expect(screen.getByLabelText('Tasks to import').tagName).toBe('TEXTAREA')
  })
  it('preview', async () => {
    render(<PasteImport defaultList="Tasks" onImport={() => true} />)
    expect(screen.queryByRole('table')).toBeNull()
    await userEvent.click(screen.getByLabelText('Tasks to import'))
    await userEvent.paste('Title,List,Due,Done\nPay rent,Home,2027-03-04,yes\nCall Sam,,,')
    const table = screen.getByRole('table', { name: 'Preview: 2 tasks' })
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Title', 'List', 'Due', 'Done'])
    const rows = within(table).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(rows).toEqual([['Pay rent', 'Home', '2027-03-04', 'Yes'], ['Call Sam', 'Tasks', '', 'No']])
  })
  it('preview-steps: a Steps column shows how many steps each task has, only when a row has any', async () => {
    render(<PasteImport defaultList="Tasks" onImport={() => true} />)
    await userEvent.click(screen.getByLabelText('Tasks to import'))
    await userEvent.paste('Title,Steps\nPack,"Passport; Charger"\nCall Sam,')
    const table = screen.getByRole('table', { name: 'Preview: 2 tasks' })
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Title', 'List', 'Due', 'Done', 'Steps'])
    const rows = within(table).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(rows).toEqual([['Pack', 'Tasks', '', 'No', '2'], ['Call Sam', 'Tasks', '', 'No', '0']])
  })
  it('problems', async () => {
    const { container } = render(<PasteImport defaultList="Tasks" onImport={() => true} />)
    await userEvent.click(screen.getByLabelText('Tasks to import'))
    await userEvent.paste('Title,Due\nA,soon')
    expect(container.querySelector('ul.problems li')?.textContent).toBe('Row 1: "soon" is not a date, so the task has no due date.')
    expect(screen.getByRole('table', { name: 'Preview: 1 task' })).toBeTruthy()
  })
  it('import', async () => {
    const onImport = vi.fn(() => true)
    render(<PasteImport defaultList="Tasks" onImport={onImport} />)
    expect((screen.getByRole('button', { name: 'Import 0 tasks' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByLabelText('Tasks to import'))
    await userEvent.paste('Milk\nBread')
    await userEvent.click(screen.getByRole('button', { name: 'Import 2 tasks' }))
    expect(onImport).toHaveBeenCalledWith([
      { title: 'Milk', list: 'Tasks', due: null, notes: '', important: false, done: false, steps: [] },
      { title: 'Bread', list: 'Tasks', due: null, notes: '', important: false, done: false, steps: [] },
    ])
    expect((screen.getByLabelText('Tasks to import') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getByRole('status').textContent).toBe('Imported 2 tasks.')
  })
})
