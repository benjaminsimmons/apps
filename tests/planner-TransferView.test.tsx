// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { claudeUrl, importPrompt } from '../src/shared/askClaude.ts'
import { EMAIL_TASK, TODO_TASK, TransferView, type TransferViewProps } from '../src/planner/TransferView.tsx'

const props = (extra: Partial<TransferViewProps> = {}): TransferViewProps => ({
  appUrl: 'https://example.test/apps/', defaultList: 'Tasks', onExportJson: vi.fn(), onExportCsv: vi.fn(), onRestore: vi.fn(() => true), onImport: vi.fn(() => true), ...extra,
})

describe('TransferView', () => {
  it('heading', () => {
    render(<TransferView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Import and export' }).id).toBe('view-title')
  })
  it('backup', async () => {
    const p = props()
    render(<TransferView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Back up' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(p.onExportJson).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Download spreadsheet (CSV)' }))
    expect(p.onExportCsv).toHaveBeenCalled()
  })
  it('restore', async () => {
    const p = props()
    render(<TransferView {...p} />)
    const input = screen.getByLabelText('Choose a backup file') as HTMLInputElement
    expect(input.getAttribute('accept')).toBe('.json,application/json')
    await userEvent.upload(input, new File(['{"version":1}'], 'backup.json', { type: 'application/json' }))
    await vi.waitFor(() => expect(p.onRestore).toHaveBeenCalledWith('{"version":1}'))
    expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Backup restored.')
    expect(screen.getByRole('heading', { level: 2, name: 'Restore a backup' })).toBeTruthy()
    expect(screen.getByText(/including tasks you have deleted since/)).toBeTruthy()
    expect(input.value).toBe('')
  })
  it('restore-failed', async () => {
    const p = props({ onRestore: vi.fn(() => false) })
    render(<TransferView {...p} />)
    await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File(['junk'], 'b.json', { type: 'application/json' }))
    await vi.waitFor(() => expect(p.onRestore).toHaveBeenCalledWith('junk'))
    expect(screen.queryByText('Backup restored.')).toBeNull()
  })
  it('paste', () => {
    render(<TransferView {...props()} />)
    expect(screen.getByLabelText('Tasks to import')).toBeTruthy()
  })
  it('ask-claude', () => {
    render(<TransferView {...props()} />)
    const todo = screen.getByRole('link', { name: 'Ask Claude to import from Microsoft To Do' })
    expect(todo.getAttribute('href')).toBe(claudeUrl(importPrompt(TODO_TASK, 'https://example.test/apps/#/planner/transfer', 'https://example.test/apps/#/planner/for-ai')))
    expect(todo.getAttribute('target')).toBe('_blank')
    expect(todo.getAttribute('rel')).toBe('noreferrer')
    const mail = screen.getByRole('link', { name: 'Ask Claude to find tasks in my email' })
    expect(mail.getAttribute('href')).toBe(claudeUrl(importPrompt(EMAIL_TASK, 'https://example.test/apps/#/planner/transfer', 'https://example.test/apps/#/planner/for-ai')))
  })
  it('task-texts', () => {
    expect(TODO_TASK).toBe('Open Microsoft To Do at https://to-do.office.com and list every task in each of my lists, with its list name, due date, notes, whether it is important and whether it is done.')
    expect(EMAIL_TASK).toBe('Search my email from the last two weeks for things I need to do, such as bills, appointments and replies I promised, and list each one as a task, with its due date where there is one.')
  })
  it('schema-link', () => {
    render(<TransferView {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'For AI assistants and other apps' })).toBeTruthy()
    expect(screen.getByText(/^This app's backup file follows a published format/)).toBeTruthy()
    const link = screen.getByRole('link', { name: 'The file format (JSON Schema)' })
    expect(link.getAttribute('href')).toBe(window.location.origin + '/schemas/planner.schema.json')
    expect(link.getAttribute('target')).toBe('_blank')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('For AI assistants and other apps')).toBe(headings.indexOf('Restore a backup') - 1)
  })
})
