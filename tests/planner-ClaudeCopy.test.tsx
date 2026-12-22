// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ClaudeCopy } from '../src/planner/ClaudeCopy.tsx'
import { CLAUDE_FILE } from '../src/planner/persist.ts'
import { exportJson } from '../src/planner/transfer.ts'
import type { TextStore } from '../src/shared/storage.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

afterEach(cleanup)

function store(kind: TextStore['kind'], files: Map<string, string>, failWrite = false) {
  let reads = 0
  const s: TextStore = {
    kind, label: kind,
    async read(name) { reads += 1; return files.get(name) ?? null },
    async write(name, text) { if (failWrite) throw new Error('signed out'); files.set(name, text) },
  }
  return { s, reads: () => reads }
}
const data = sampleData([sampleTask('a', 'tasks', { title: 'Mine' })])
const INTRO = 'Claude can work in your lists at the same time as you. It reads your file but never changes it: it saves its changes to its own copy, planner-claude.json, next to your file, and Planner merges them in, the most recent change winning. Claude\'s changes show within a minute, or when you press Refresh.'
const ON = 'Claude\'s copy is on. To stop it, delete the file ending planner-claude.json from your folder or Google Drive.'

describe('ClaudeCopy', () => {
  it('browser-hidden: nothing in this browser, and the store is never read', () => {
    const st = store('browser', new Map())
    const { container } = render(<ClaudeCopy store={st.s} data={data} />)
    expect(container.innerHTML).toBe('')
    expect(st.reads()).toBe(0)
  })
  it('heading: the section explains Claude\'s copy', async () => {
    render(<ClaudeCopy store={store('folder', new Map()).s} data={data} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Claude\'s own copy' }).id).toBe('claude-copy-title')
    expect(screen.getByText(INTRO)).toBeTruthy()
    expect(document.querySelector('section.claude-copy')?.getAttribute('aria-labelledby')).toBe('claude-copy-title')
    await screen.findByRole('button', { name: 'Let Claude edit' })
  })
  it('checks and none: no copy yet shows the button, which makes the copy from the data', async () => {
    const files = new Map<string, string>()
    render(<ClaudeCopy store={store('drive', files).s} data={data} />)
    expect(screen.queryByRole('button')).toBeNull()
    await userEvent.click(await screen.findByRole('button', { name: 'Let Claude edit' }))
    expect((await screen.findByRole('status')).textContent).toBe(ON)
    expect(files.get(CLAUDE_FILE)).toBe(exportJson(data))
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('on: an existing copy shows the on text and no button', async () => {
    render(<ClaudeCopy store={store('folder', new Map([[CLAUDE_FILE, exportJson(data)]])).s} data={data} />)
    expect((await screen.findByRole('status')).textContent).toBe(ON)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('failed: a copy that cannot be made says so and offers the button again', async () => {
    render(<ClaudeCopy store={store('drive', new Map(), true).s} data={data} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Let Claude edit' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Claude\'s copy could not be made. Check that you are still signed in, then try again.')
    expect((screen.getByRole('button', { name: 'Let Claude edit' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('agent: another agent\'s section names it, and its button makes that agent\'s copy without Ben\'s decisions', async () => {
    const files = new Map<string, string>()
    const decided = sampleData([sampleTask('a', 'tasks', { decisions: [{ documentType: 'plan', round: 1, answer: 'approve', fingerprint: 'f', at: 'x' }] })])
    render(<ClaudeCopy store={store('folder', files).s} data={decided} agent="qwen" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Qwen\'s own copy' }).id).toBe('qwen-copy-title')
    await userEvent.click(await screen.findByRole('button', { name: 'Let Qwen edit' }))
    expect((await screen.findByRole('status')).textContent).toBe('Qwen\'s copy is on. To stop it, delete the file ending planner-qwen.json from your folder or Google Drive.')
    expect(files.get('planner-qwen.json')).toContain('"title": "Task a"')
    expect(files.get('planner-qwen.json')).not.toContain('decisions')
  })
})
