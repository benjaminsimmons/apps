// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsPage, type SettingsPageProps } from '../src/planner/SettingsPage.tsx'
import { exportJson } from '../src/planner/transfer.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

afterEach(cleanup)

// Coding with AI on, so Settings shows every agent's copy; every copy is there, so each section shows its on text.
const from = { ...sampleData(), settings: { ...sampleData().settings, codingWithAi: true } }
const store: TextStore = { kind: 'folder', label: 'Folder: tasks', read: async () => exportJson(from), write: async () => undefined }
function Page(extra: Partial<SettingsPageProps>) {
  const { data, actions } = usePageData(from)
  return <SettingsPage data={data} store={store} actions={actions} canUseFolder={false} onUseBrowser={() => undefined}
    onUseFolder={() => undefined} onUseDrive={null} geminiKey="" onGeminiKey={() => undefined} {...extra} />
}

describe('SettingsPage: the copy-merged line', () => {
  it('copy-merged: Claude\'s section says when its copy was last merged in, and only Claude\'s does', async () => {
    render(<Page copyMerge={{ at: new Date().toISOString(), changes: 2 }} />)
    const line = await screen.findByText('Claude\'s copy last merged in just now, bringing 2 changes.')
    await screen.findByText(/^Gemini's copy is on\./)
    await screen.findByText(/^Qwen's copy is on\./)
    expect(document.querySelectorAll('.copy-merged')).toHaveLength(1)
    expect(line.closest('section')?.getAttribute('aria-labelledby')).toBe('claude-copy-title')
  })
  it('copy-merged: before any merge, Claude\'s section says so', async () => {
    render(<Page />)
    expect(await screen.findByText('Claude\'s copy has not been merged in yet.')).toBeTruthy()
  })
})
