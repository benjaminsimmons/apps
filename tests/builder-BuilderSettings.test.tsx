// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BuilderSettings } from '../src/builder/BuilderSettings.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const store: TextStore = { kind: 'folder', label: 'Folder: tasks', read: async () => null, write: async () => undefined }
const from = sampleData()
function Page({ onData }: { onData?: (d: PlannerData) => void }) {
  const { data, actions } = usePageData(from, onData)
  return <BuilderSettings data={data} today="2027-03-02" store={store} actions={actions} canUseFolder={false} onUseBrowser={() => undefined}
    onUseFolder={() => undefined} onUseDrive={null} geminiKey="" onGeminiKey={() => undefined} />
}

describe('BuilderSettings', () => {
  it('coding ("Planner: a setting that turns on coding with AI"): it starts off; switching it on is saved and shows Let Qwen edit and Let Gemini edit', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    const box = screen.getByLabelText('Turn on coding with AI') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.queryByRole('button', { name: 'Let Qwen edit' })).toBeNull()
    await userEvent.click(box)
    expect(onData.mock.lastCall?.[0].settings.codingWithAi).toBe(true)
    expect(await screen.findByRole('button', { name: 'Let Qwen edit' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Let Gemini edit' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Let Claude edit' })).toBeNull()
  })
  it('repository and store: the repository is saved in the tasks file, and where the tasks are saved shows', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    await userEvent.type(screen.getByLabelText('Repository'), 'octo/planner{Enter}')
    expect(onData.mock.lastCall?.[0].settings.repo).toBe('octo/planner')
    expect(screen.getByText(/Folder: tasks/)).toBeTruthy()
    expect(screen.getByRole('link', { name: "Planner's Settings" }).getAttribute('href')).toBe('#/planner/settings')
  })
})
