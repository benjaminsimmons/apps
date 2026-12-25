// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SettingsPage, type SettingsPageProps } from '../src/planner/SettingsPage.tsx'
import type { PlannerData } from '../src/planner/types.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData } from './planner-fixtures.ts'
import { usePageData } from './planner-page-data.ts'

const store = (kind: TextStore['kind'], label: string): TextStore => ({ kind, label, read: async () => null, write: async () => undefined })
const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: PlannerData) => void } & Partial<SettingsPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <SettingsPage data={data} store={store('browser', 'This browser')} actions={actions} canUseFolder={false} onUseBrowser={() => undefined}
    onUseFolder={() => undefined} onUseDrive={null} geminiKey="" onGeminiKey={() => undefined} {...rest} />
}

describe('SettingsPage', () => {
  it('settings', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    await userEvent.click(screen.getByLabelText('Show move up and down buttons'))
    expect(onData.mock.lastCall?.[0].settings.moveButtons).toBe(true)
  })
  it('areas', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    expect(screen.queryByRole('heading', { level: 3, name: 'Areas' })).toBeNull()
    await userEvent.click(screen.getByLabelText('Show areas, priorities and Focus plans'))
    await userEvent.type(screen.getByLabelText('New area'), 'Home{Enter}')
    expect(onData.mock.lastCall?.[0].areas.map((a) => a.name)).toEqual(['Home'])
    await userEvent.click(screen.getByRole('button', { name: 'Delete area: Home' }))
    expect(screen.queryByRole('button', { name: 'Delete area: Home' })).toBeNull()
  })
  it('layouts', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page onData={onData} />)
    await userEvent.type(screen.getByLabelText('New layout'), 'Dated work{Enter}')
    expect(onData.mock.lastCall?.[0].settings.layouts?.map((l) => l.name)).toEqual(['Dated work'])
  })
  it('claude', async () => {
    const { unmount } = render(<Page store={store('folder', 'Folder: tasks')} />)
    expect(await screen.findByRole('button', { name: 'Let Claude edit' })).toBeTruthy()
    unmount()
    render(<Page />)
    expect(screen.queryByRole('button', { name: 'Let Claude edit' })).toBeNull()
  })
  it('section-menu: every section in the menu has its heading on the page; Claude\'s copy only when Claude can reach the file', async () => {
    const { unmount } = render(<Page />)
    expect(within(screen.getByRole('navigation', { name: 'Settings sections' })).queryByRole('button', { name: "Claude's own copy" })).toBeNull()
    unmount()
    render(<Page store={store('folder', 'A folder you chose')} />)
    const buttons = within(screen.getByRole('navigation', { name: 'Settings sections' })).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Where your tasks are saved', 'Coding with AI', "Claude's own copy", 'Proposed changes', 'Planning extras', 'Custom fields', 'Task layouts', 'Code links', 'Ordering', 'AI helper'])
    for (const b of buttons) {
      await userEvent.click(b)
      expect(document.activeElement?.tagName, b.textContent ?? '').toBe('H2')
      expect(document.activeElement?.parentElement?.parentElement).toBe(document.querySelector('section.settings-page'))
    }
  })
})

describe('SettingsPage proposals', () => {
  it('proposals: a waiting proposal shows on Settings, changes nothing, and takes effect on Accept', async () => {
    const { addProposal } = await import('../src/planner/proposals.ts')
    const start = addProposal(sampleData(), { kind: 'setting', setting: 'moveButtons', value: true }, '', 'p1', new Date('2027-01-04T09:00:00.000Z'))
    const onData = vi.fn<(d: PlannerData) => void>()
    function WithProposal() {
      const { data, actions } = usePageData(start, onData)
      return <SettingsPage data={data} store={store('browser', 'This browser')} actions={actions} canUseFolder={false} onUseBrowser={() => undefined}
        onUseFolder={() => undefined} onUseDrive={null} geminiKey="" onGeminiKey={() => undefined} />
    }
    render(<WithProposal />)
    expect((screen.getByLabelText('Show move up and down buttons') as HTMLInputElement).checked).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Accept: Turn the Move up and Move down buttons on.' }))
    expect(onData.mock.lastCall?.[0].settings.moveButtons).toBe(true)
    expect((screen.getByLabelText('Show move up and down buttons') as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText(/^No changes are proposed\./)).toBeTruthy()
  })

  it('section: given section "proposals", Settings opens at the proposals', async () => {
    // "Planner: show a notice outside Settings when Claude has proposed a change"
    const { addProposal } = await import('../src/planner/proposals.ts')
    const start = addProposal(sampleData(), { kind: 'setting', setting: 'moveButtons', value: true }, '', 'p1', new Date('2027-01-04T09:00:00.000Z'))
    function AtProposals() {
      const { data, actions } = usePageData(start)
      return <SettingsPage data={data} store={store('browser', 'This browser')} actions={actions} canUseFolder={false} onUseBrowser={() => undefined}
        onUseFolder={() => undefined} onUseDrive={null} geminiKey="" onGeminiKey={() => undefined} section="proposals" />
    }
    render(<AtProposals />)
    expect(document.activeElement?.id).toBe('proposals-title')
  })

  it('no-proposals: in this browser, with none waiting, Settings shows no proposals section', () => {
    render(<Page />)
    expect(screen.queryByRole('heading', { name: 'Proposed changes' })).toBeNull()
  })
  it('coding ("Planner: a setting that turns on coding with AI"): Coding with AI starts off, with only Let Claude edit; switching it on shows Let Qwen edit and Let Gemini edit', async () => {
    const onData = vi.fn<(d: PlannerData) => void>()
    render(<Page store={store('folder', 'Folder: tasks')} onData={onData} />)
    expect(await screen.findByRole('button', { name: 'Let Claude edit' })).toBeTruthy()
    const box = screen.getByLabelText('Turn on coding with AI') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.queryByRole('button', { name: 'Let Qwen edit' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Let Gemini edit' })).toBeNull()
    await userEvent.click(box)
    expect(onData.mock.lastCall?.[0].settings.codingWithAi).toBe(true)
    expect(await screen.findByRole('button', { name: 'Let Qwen edit' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Let Gemini edit' })).toBeTruthy()
  })
})
