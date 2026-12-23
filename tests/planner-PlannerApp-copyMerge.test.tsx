// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { parseHash } from '../src/shared/router.ts'
import { CLAUDE_FILE, DATA_FILE } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const milk = sampleTask('a', 'shop', { title: 'Buy milk' })
const files = new Map([
  [DATA_FILE, exportJson(sampleData([milk]))],
  [CLAUDE_FILE, exportJson(sampleData([milk, sampleTask('c', 'shop', { title: 'Buy bread' })]))],
])
const store: TextStore = {
  kind: 'folder', label: 'Folder: tasks',
  read: async (name: string) => files.get(name) ?? null,
  write: async (name: string, text: string) => void files.set(name, text),
}
const noFetch: FetchLike = async () => { throw new Error('no network in tests') }

describe('PlannerApp: the copy-merged line', () => {
  it('copy-merged: Settings says when Claude\'s copy was merged in on loading, and what it brought', async () => {
    render(<PlannerApp store={store} route={parseHash('#/planner/settings')} appUrl="https://example.test/" canUseFolder={false}
      onUseBrowser={vi.fn()} onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={vi.fn()} fetchFn={noFetch} />)
    await waitFor(() => expect(screen.queryByText('Loading your tasks…')).toBeNull())
    expect(await screen.findByText('Claude\'s copy last merged in just now, bringing 1 change.')).toBeTruthy()
  })
})
