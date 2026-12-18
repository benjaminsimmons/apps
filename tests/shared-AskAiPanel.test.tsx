// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APPLY_FAILED, AskAiPanel, IMPROVE_START, loadSchema, type AskAiPanelProps } from '../src/shared/AskAiPanel.tsx'
import { NOT_A_FILE, NOT_A_PAGE, boxedPage } from '../src/shared/aiAnswer.ts'
import type { SavedPage } from '../src/shared/savedPages.ts'
import { buildPrompt } from '../src/shared/aiPrompt.ts'
import { claudeUrl } from '../src/shared/askClaude.ts'

const URL = 'https://example.test/apps/schemas/exercise.schema.json'
const props = (extra: Partial<AskAiPanelProps> = {}): AskAiPanelProps => ({
  appName: 'Exercise planner', schemaUrl: URL, task: 'change-data',
  context: [{ label: 'My plan', text: 'Knees plan' }, { label: 'My logs', text: 'Two sessions' }], ...extra,
})
const prompt = (): string => screen.getByText((_, el) => el?.tagName === 'PRE').textContent ?? ''
afterEach(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }) })

// No schema can be read unless a test says so, so Gemini gets the address alone.
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('no network in tests')))) })

describe('AskAiPanel', () => {
  it('heading, task, request and context', () => {
    render(<AskAiPanel {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Ask an AI' }).id).toBe('ask-ai-title')
    expect(screen.getByRole('group', { name: 'What should it do?' })).toBeTruthy()
    expect(screen.getAllByRole('radio').map((r) => (r.closest('label')?.textContent))).toEqual(['Make a file to import', 'Change my data', 'Review my progress', 'Build a screen of my own'])
    expect((screen.getByRole('radio', { name: 'Change my data' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByLabelText('What do you want?') as HTMLTextAreaElement).value).toBe('')
    expect(screen.getAllByRole('checkbox').every((c) => (c as HTMLInputElement).checked)).toBe(true)
  })

  it('context: no fieldset when the app offers none', () => {
    render(<AskAiPanel {...props({ context: [] })} />)
    expect(screen.queryByRole('group', { name: 'What it may see' })).toBeNull()
  })

  it('preview: follows the task, the request and the ticked context', async () => {
    render(<AskAiPanel {...props()} />)
    await userEvent.type(screen.getByLabelText('What do you want?'), 'Easier week')
    await userEvent.click(screen.getByRole('radio', { name: 'Review my progress' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'My plan' }))
    expect(prompt()).toBe(buildPrompt({ appName: 'Exercise planner', task: 'review-progress', request: 'Easier week', schemaUrl: URL, context: [{ label: 'My logs', text: 'Two sessions' }] }))
    expect(screen.getByRole('link', { name: 'Open in Claude' }).getAttribute('href')).toBe(claudeUrl(prompt()))
    expect(screen.getByRole('link', { name: 'Open in Claude' }).getAttribute('rel')).toBe('noreferrer')
  })

  it('copy: copies the prompt, or says how to copy by hand', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<AskAiPanel {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt' }))
    expect(writeText).toHaveBeenCalledWith(prompt())
    expect(screen.getByRole('status').textContent).toBe('Prompt copied. Paste it into any AI.')
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt' }))
    expect(screen.getByRole('status').textContent).toBe('Copying did not work. Select the prompt and copy it.')
  })

  it('no Gemini buttons without askGemini', () => {
    render(<AskAiPanel {...props()} />)
    expect(screen.queryByRole('button', { name: 'Improve my wording with Gemini' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ask Gemini here' })).toBeNull()
  })

  it('improve: rewrites the request with Gemini', async () => {
    const askGemini = vi.fn(() => Promise.resolve('  Plan an easier week with two short sessions.  '))
    render(<AskAiPanel {...props({ askGemini })} />)
    const improve = screen.getByRole('button', { name: 'Improve my wording with Gemini' }) as HTMLButtonElement
    expect(improve.disabled).toBe(true)
    await userEvent.type(screen.getByLabelText('What do you want?'), ' easier ')
    await userEvent.click(improve)
    expect(askGemini).toHaveBeenCalledWith(IMPROVE_START + 'easier')
    expect(IMPROVE_START).toBe('Rewrite this request to an AI so it is clear and specific. Keep its meaning. Reply with only the rewritten request.\n')
    await waitFor(() => expect((screen.getByLabelText('What do you want?') as HTMLTextAreaElement).value).toBe('Plan an easier week with two short sessions.'))
    expect(screen.getByRole('status').textContent).toBe('Wording improved. Check it before you send it.')
  })

  it('ask, working and failed', async () => {
    let finish: (text: string) => void = () => undefined
    const askGemini = vi.fn(() => new Promise<string>((resolve) => { finish = resolve }))
    const { container } = render(<AskAiPanel {...props({ askGemini })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await waitFor(() => expect(askGemini).toHaveBeenCalledWith(prompt()))
    expect(screen.getByRole('status').textContent).toBe('Asking Gemini…')
    expect((screen.getByRole('button', { name: 'Ask Gemini here' }) as HTMLButtonElement).disabled).toBe(true)
    finish('{"plans":[]}')
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Gemini answered.'))
    expect(container.querySelectorAll('pre')).toHaveLength(1)
    expect(container.querySelector('.ai-answer')).toBeNull()
    expect(container.textContent).not.toContain('{"plans":[]}')
    askGemini.mockImplementationOnce(() => Promise.reject(new Error('No key')))
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Gemini did not answer: No key'))
    expect(screen.getByRole('button', { name: "Download Gemini's file" })).toBeTruthy()
  })

  it('file: download, apply and undo; an unreadable answer has no buttons', async () => {
    const open = vi.fn((url?: string | URL, target?: string) => { void url; void target; return null })
    vi.stubGlobal('open', open)
    const askGemini = vi.fn(() => Promise.resolve('```json\n{"version": 1}\n```'))
    const onApply = vi.fn((text: string): number | null => { void text; return 3 })
    const onUndo = vi.fn(() => true)
    const isFile = (text: string): boolean => text.includes('"version"')
    const clicks: string[] = []
    const realCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = realCreate(tag)
      if (tag === 'a') el.addEventListener('click', (e) => { e.preventDefault(); clicks.push((el as HTMLAnchorElement).download) })
      return el
    })
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:file')
    globalThis.URL.revokeObjectURL = vi.fn()
    render(<AskAiPanel {...props({ askGemini, isFile, onApply, onUndo, today: '2027-01-03' })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Download Gemini's file" }))
    expect(clicks).toEqual(['exercise-gemini-2027-01-03.json'])
    await userEvent.click(screen.getByRole('button', { name: "Apply Gemini's changes" }))
    expect(onApply).toHaveBeenCalledWith('{"version": 1}')
    expect(screen.getByRole('status').textContent).toBe("Applied Gemini's changes: 3 items changed.")
    expect(screen.queryByRole('button', { name: "Apply Gemini's changes" })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe("Gemini's changes were undone.")
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(screen.queryByRole('button', { name: "Apply Gemini's changes" })).toBeNull()
    onApply.mockImplementationOnce(() => null)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Apply Gemini's changes" }))
    expect(screen.getByRole('alert').textContent).toBe(APPLY_FAILED)
    expect(APPLY_FAILED).toBe("Gemini's changes could not be applied.")
    askGemini.mockImplementationOnce(() => Promise.resolve('Sure! Here is what I changed.'))
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(NOT_A_FILE))
    expect(screen.queryByRole('button', { name: "Download Gemini's file" })).toBeNull()
    expect(screen.queryByRole('button', { name: "Apply Gemini's changes" })).toBeNull()
    expect(open).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: "Open Gemini's answer" }))
    expect(open).toHaveBeenCalledTimes(1)
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('file: no Apply button without onApply, and any JSON object counts without isFile', async () => {
    const askGemini = vi.fn(() => Promise.resolve('{"anything": true}'))
    render(<AskAiPanel {...props({ askGemini })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    expect(await screen.findByRole('button', { name: "Download Gemini's file" })).toBeTruthy()
    expect(screen.queryByRole('button', { name: "Apply Gemini's changes" })).toBeNull()
  })

  it('page: opens boxed in a new tab and can be saved under a name', async () => {
    const html = '<!DOCTYPE html><html><body><p>My chart</p></body></html>'
    const open = vi.fn((url?: string | URL, target?: string) => { void url; void target; return null })
    vi.stubGlobal('open', open)
    const blobs: Blob[] = []
    globalThis.URL.createObjectURL = vi.fn((b: Blob | MediaSource) => { blobs.push(b as Blob); return 'blob:page' })
    globalThis.URL.revokeObjectURL = vi.fn()
    const askGemini = vi.fn(() => Promise.resolve('```html\n' + html + '\n```'))
    const onSavePage = vi.fn((name: string, page: string) => { void name; void page; return true })
    render(<AskAiPanel {...props({ askGemini, onSavePage, pages: [], task: 'build-screen' })} />)
    await userEvent.type(screen.getByLabelText('What do you want?'), 'A chart of my week')
    expect(screen.getByText('No saved pages yet.').className).toBe('empty')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Open Gemini's page" }))
    expect(open).toHaveBeenCalledWith('blob:page', '_blank')
    expect(blobs[0].type).toBe('text/html')
    expect(await blobs[0].text()).toBe(boxedPage(html))
    await userEvent.click(screen.getByRole('button', { name: 'Save this page' }))
    const name = screen.getByLabelText('Page name') as HTMLInputElement
    expect(name.value).toBe('A chart of my week')
    await userEvent.clear(name)
    await userEvent.type(name, 'Week chart')
    await userEvent.click(screen.getByRole('button', { name: 'Save page' }))
    expect(onSavePage).toHaveBeenCalledWith('Week chart', html)
    expect(screen.getByRole('status').textContent).toBe('Page saved.')
    expect(screen.queryByLabelText('Page name')).toBeNull()
    askGemini.mockImplementationOnce(() => Promise.resolve('<div>just a piece</div>'))
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(NOT_A_PAGE))
    expect(screen.queryByRole('button', { name: "Open Gemini's page" })).toBeNull()
    expect(screen.getByRole('button', { name: "Open Gemini's answer" })).toBeTruthy()
    vi.unstubAllGlobals()
  })

  it('words: plain words open as text in a new tab', async () => {
    const open = vi.fn((url?: string | URL, target?: string) => { void url; void target; return null })
    vi.stubGlobal('open', open)
    const blobs: Blob[] = []
    globalThis.URL.createObjectURL = vi.fn((b: Blob | MediaSource) => { blobs.push(b as Blob); return 'blob:words' })
    globalThis.URL.revokeObjectURL = vi.fn()
    const askGemini = vi.fn(() => Promise.resolve('  You did well this week.  '))
    const { container } = render(<AskAiPanel {...props({ askGemini, task: 'review-progress' })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await userEvent.click(await screen.findByRole('button', { name: "Open Gemini's answer" }))
    expect(open).toHaveBeenCalledWith('blob:words', '_blank')
    expect(blobs[0].type).toBe('text/plain;charset=utf-8')
    expect(await blobs[0].text()).toBe('You did well this week.')
    expect(container.textContent).not.toContain('You did well')
    vi.unstubAllGlobals()
  })

  it('saved: lists live pages to open, rename and delete', async () => {
    const pages: SavedPage[] = [
      { id: 'pg1', updatedAt: '2027-01-03T00:00:00.000Z', name: 'Week chart', html: '<html><body>A</body></html>', savedOn: '2027-01-03' },
      { id: 'pg2', updatedAt: '2027-01-03T00:00:00.000Z', name: 'Gone', html: '<html></html>', savedOn: '2027-01-02', deleted: true },
    ]
    const open = vi.fn((url?: string | URL, target?: string) => { void url; void target; return null })
    vi.stubGlobal('open', open)
    const confirm = vi.fn((text?: string) => { void text; return true })
    vi.stubGlobal('confirm', confirm)
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:saved')
    globalThis.URL.revokeObjectURL = vi.fn()
    const onSavePage = vi.fn(() => true)
    const onRenamePage = vi.fn((id: string, name: string) => { void id; void name; return true })
    const onDeletePage = vi.fn((id: string) => { void id; return true })
    const { container } = render(<AskAiPanel {...props({ pages, onSavePage, onRenamePage, onDeletePage })} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Saved pages' }).id).toBe('saved-pages-title')
    const rows = container.querySelectorAll('ul.saved-pages li')
    expect(rows).toHaveLength(1)
    expect(rows[0].querySelector('.name')?.textContent).toBe('Week chart')
    expect(rows[0].querySelector('.facts')?.textContent).toBe('Saved 2027-01-03')
    await userEvent.click(screen.getByRole('button', { name: 'Open Week chart' }))
    expect(open).toHaveBeenCalledWith('blob:saved', '_blank')
    await userEvent.click(screen.getByRole('button', { name: 'Rename Week chart' }))
    const box = screen.getByLabelText('New name') as HTMLInputElement
    expect(box.id).toBe('rename-pg1')
    expect(box.value).toBe('Week chart')
    await userEvent.clear(box)
    await userEvent.type(box, 'My week')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(onRenamePage).toHaveBeenCalledWith('pg1', 'My week')
    expect(screen.queryByLabelText('New name')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete Week chart' }))
    expect(confirm).toHaveBeenCalledWith('Delete the page "Week chart"?')
    expect(onDeletePage).toHaveBeenCalledWith('pg1')
    confirm.mockImplementationOnce(() => false)
    await userEvent.click(screen.getByRole('button', { name: 'Delete Week chart' }))
    expect(onDeletePage).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('saved: no list without onSavePage', () => {
    render(<AskAiPanel {...props({ pages: [] })} />)
    expect(screen.queryByRole('heading', { name: 'Saved pages' })).toBeNull()
  })
  it('no-data-ticked', async () => {
    const HINT = 'Gemini can only change what it can see. Tick at least one box under What it may see.'
    render(<AskAiPanel {...props()} />)
    expect(screen.queryByText(HINT)).toBeNull()
    await userEvent.click(screen.getByRole('checkbox', { name: 'My plan' }))
    expect(screen.queryByText(HINT)).toBeNull()
    await userEvent.click(screen.getByRole('checkbox', { name: 'My logs' }))
    expect(screen.getByText(HINT).className).toBe('hint')
    await userEvent.click(screen.getByRole('radio', { name: 'Make a file to import' }))
    expect(screen.queryByText(HINT)).toBeNull()
  })
  it('schema-for-every-ai: the preview, Copy, Open in Claude and Ask Gemini here all carry the schema itself', async () => {
    const fetchSchema = vi.fn(async (url: string) => ({ url, ok: true, text: async () => '{\n  "title": "Exercise planner"\n}' }))
    vi.stubGlobal('fetch', fetchSchema)
    const askGemini = vi.fn(async (sent: string) => (sent === '' ? '' : 'Not a file'))
    render(<AskAiPanel {...props({ askGemini })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    const withSchema = buildPrompt({ appName: 'Exercise planner', task: 'change-data', request: '', schemaUrl: URL, context: props().context, schemaText: '{"title":"Exercise planner"}' })
    await waitFor(() => expect(askGemini).toHaveBeenCalledWith(withSchema))
    expect(fetchSchema).toHaveBeenCalledWith(URL)
    expect(withSchema).toContain('This is that schema:\n{"title":"Exercise planner"}')
    await waitFor(() => expect(prompt()).toBe(withSchema))
    expect(screen.getByRole('link', { name: 'Open in Claude' }).getAttribute('href')).toBe(claudeUrl(withSchema))
  })
  it('load-schema: blank when the schema cannot be read', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, text: async () => 'Not found' })))
    expect(await loadSchema(URL)).toBe('')
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => 'not json' })))
    expect(await loadSchema(URL)).toBe('')
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => '{ "a": [1, 2] }' })))
    expect(await loadSchema(URL)).toBe('{"a":[1,2]}')
  })
  it('pick-changes: each change gets a tick box, and only the ticked ones are applied', async () => {
    const current = { version: 1, trips: [{ id: 't1', name: 'Hobart' }], todos: [] }
    const file = { version: 1, trips: [{ id: 't1', name: 'Hobart' }, { id: 't2', name: 'Perth' }], todos: [{ id: 'd1', title: 'Pack' }] }
    const askGemini = vi.fn(async (sent: string) => (sent === '' ? '' : JSON.stringify(file)))
    const onApply = vi.fn((text: string): number | null => (text === '' ? null : 1))
    render(<AskAiPanel {...props({ askGemini, onApply, current })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    const perth = await screen.findByRole('checkbox', { name: 'Trips: Perth (new)' })
    const pack = screen.getByRole('checkbox', { name: 'To-dos: Pack (new)' })
    expect(screen.getByRole('group', { name: "Gemini's changes" })).toBeTruthy()
    expect(screen.queryByRole('checkbox', { name: /Hobart/ })).toBeNull()
    expect((perth as HTMLInputElement).checked && (pack as HTMLInputElement).checked).toBe(true)
    await userEvent.click(perth)
    await userEvent.click(pack)
    expect((screen.getByRole('button', { name: "Apply Gemini's changes" }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(pack)
    await userEvent.click(screen.getByRole('button', { name: "Apply Gemini's changes" }))
    expect(JSON.parse(onApply.mock.calls[0][0])).toEqual({ version: 1, trips: [], todos: [{ id: 'd1', title: 'Pack' }] })
    expect(screen.queryByRole('group', { name: "Gemini's changes" })).toBeNull()
  })
  it('pick-changes: a file that changes nothing says so', async () => {
    const current = { version: 1, trips: [{ id: 't1', name: 'Hobart' }] }
    const askGemini = vi.fn(async (sent: string) => (sent === '' ? '' : JSON.stringify(current)))
    render(<AskAiPanel {...props({ askGemini, onApply: () => 0, current })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    expect(await screen.findByText("Gemini's file changes nothing.")).toBeTruthy()
    expect((screen.getByRole('button', { name: "Apply Gemini's changes" }) as HTMLButtonElement).disabled).toBe(true)
  })
})
