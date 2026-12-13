// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AskAiPanel, IMPROVE_START, type AskAiPanelProps } from '../src/shared/AskAiPanel.tsx'
import { buildPrompt } from '../src/shared/aiPrompt.ts'
import { claudeUrl } from '../src/shared/askClaude.ts'

const URL = 'https://example.test/apps/schemas/exercise.schema.json'
const props = (extra: Partial<AskAiPanelProps> = {}): AskAiPanelProps => ({
  appName: 'Exercise planner', schemaUrl: URL, task: 'change-data',
  context: [{ label: 'My plan', text: 'Knees plan' }, { label: 'My logs', text: 'Two sessions' }], ...extra,
})
const prompt = (): string => screen.getByText((_, el) => el?.tagName === 'PRE' && !el.classList.contains('ai-answer')).textContent ?? ''
afterEach(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }) })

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
    expect(askGemini).toHaveBeenCalledWith(prompt())
    expect(screen.getByRole('status').textContent).toBe('Asking Gemini…')
    expect((screen.getByRole('button', { name: 'Ask Gemini here' }) as HTMLButtonElement).disabled).toBe(true)
    finish('{"plans":[]}')
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Gemini answered.'))
    expect(container.querySelector('pre.ai-answer')?.textContent).toBe('{"plans":[]}')
    askGemini.mockImplementationOnce(() => Promise.reject(new Error('No key')))
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini here' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Gemini did not answer: No key'))
    expect(container.querySelector('pre.ai-answer')?.textContent).toBe('{"plans":[]}')
  })
})
