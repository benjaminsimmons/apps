// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ClaudeCopy } from '../src/planner/ClaudeCopy.tsx'
import { CLAUDE_FILE } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData } from './planner-fixtures.ts'

afterEach(cleanup)

const data = sampleData()
const LINE = 'Claude\'s copy last merged in 5 minutes ago, bringing 3 changes.'
function store(files: Map<string, string>): TextStore {
  return { kind: 'folder', label: 'Folder: tasks', read: async (name) => files.get(name) ?? null, write: async (name, text) => void files.set(name, text) }
}

describe('ClaudeCopy: the merged line', () => {
  it('merged: with the copy on, the line comes straight after the on text', async () => {
    render(<ClaudeCopy store={store(new Map([[CLAUDE_FILE, exportJson(data)]]))} data={data} merged={LINE} />)
    const status = await screen.findByRole('status')
    const line = screen.getByText(LINE)
    expect(line.tagName).toBe('P')
    expect(line.className).toBe('copy-merged')
    expect(line.getAttribute('role')).toBeNull()
    expect(status.nextElementSibling).toBe(line)
  })
  it('merged: no line with no copy yet, or with merged left out', async () => {
    render(<ClaudeCopy store={store(new Map())} data={data} merged={LINE} />)
    await screen.findByRole('button', { name: 'Let Claude edit' })
    expect(screen.queryByText(LINE)).toBeNull()
    cleanup()
    const { container } = render(<ClaudeCopy store={store(new Map([[CLAUDE_FILE, exportJson(data)]]))} data={data} />)
    await screen.findByRole('status')
    expect(container.querySelector('.copy-merged')).toBeNull()
  })
})
