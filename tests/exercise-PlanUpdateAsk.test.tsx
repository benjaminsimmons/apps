// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ASKING, COPIED, COPY_FAILED, NEED_ANSWER, NEED_REQUEST, NO_KEY, PlanUpdateAsk, UPDATE_CAUTION, type PlanUpdateAskProps } from '../src/exercise/PlanUpdateAsk.tsx'
import { READY_REQUESTS } from '../src/exercise/planUpdate.ts'
import { claudeUrl } from '../src/shared/askClaude.ts'

const props = (extra: Partial<PlanUpdateAskProps> = {}): PlanUpdateAskProps => ({
  prompt: (request) => 'PROMPT ' + request, askGemini: null, onAnswer: () => null, ...extra,
})
const shown = (): string => screen.getByText((_, el) => el?.tagName === 'PRE').textContent ?? ''
const box = (): HTMLTextAreaElement => screen.getByLabelText('What should change?') as HTMLTextAreaElement
afterEach(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }) })

describe('PlanUpdateAsk', () => {
  it('caution', () => {
    render(<PlanUpdateAsk {...props()} />)
    expect(screen.getByText(UPDATE_CAUTION).className).toBe('hint')
  })

  it('ready-requests', async () => {
    render(<PlanUpdateAsk {...props()} />)
    const group = screen.getByRole('group', { name: 'Ready-made requests' })
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(READY_REQUESTS.map((r) => r.label))
    await userEvent.click(screen.getByRole('button', { name: 'Recovery week' }))
    expect(box().value).toBe(READY_REQUESTS[0].text)
    await userEvent.click(screen.getByRole('button', { name: 'Fit each session into 30 minutes' }))
    expect(box().value).toBe(READY_REQUESTS[0].text + '\n' + READY_REQUESTS[2].text)
  })

  it('request, preview and claude', async () => {
    render(<PlanUpdateAsk {...props()} />)
    expect(box().value).toBe('')
    await userEvent.type(box(), 'My left knee is sore')
    expect(shown()).toBe('PROMPT My left knee is sore')
    const link = screen.getByRole('link', { name: 'Open in Claude' })
    expect(link.getAttribute('href')).toBe(claudeUrl('PROMPT My left knee is sore'))
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noreferrer')
  })

  it('copy', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<PlanUpdateAsk {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy the prompt' }))
    expect(screen.getByRole('status').textContent).toBe(NEED_REQUEST)
    expect(writeText).not.toHaveBeenCalled()
    await userEvent.type(box(), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Copy the prompt' }))
    expect(writeText).toHaveBeenCalledWith('PROMPT Easier')
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(COPIED))
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    await userEvent.click(screen.getByRole('button', { name: 'Copy the prompt' }))
    expect(screen.getByRole('status').textContent).toBe(COPY_FAILED)
  })

  it('gemini', async () => {
    const askGemini = vi.fn(() => Promise.resolve('the reply'))
    const onAnswer = vi.fn(() => null)
    render(<PlanUpdateAsk {...props({ askGemini, onAnswer })} />)
    expect(screen.queryByText(NO_KEY)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ask Gemini' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect(screen.getByRole('status').textContent).toBe(NEED_REQUEST)
    expect(askGemini).not.toHaveBeenCalled()
    await userEvent.type(box(), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect(askGemini).toHaveBeenCalledWith('PROMPT Easier')
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith('the reply', "Gemini's answer"))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('gemini: waiting', async () => {
    const askGemini = vi.fn(() => new Promise<string>(() => undefined))
    render(<PlanUpdateAsk {...props({ askGemini })} />)
    await userEvent.type(box(), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect(screen.getByRole('status').textContent).toBe(ASKING)
    expect((screen.getByRole('button', { name: 'Send to Gemini' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('gemini: failures', async () => {
    const failing = vi.fn(() => Promise.reject(new Error('no network')))
    const first = render(<PlanUpdateAsk {...props({ askGemini: failing })} />)
    await userEvent.type(box(), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gemini did not answer: no network')
    first.unmount()
    const onAnswer = vi.fn(() => 'That answer could not be read.')
    render(<PlanUpdateAsk {...props({ askGemini: () => Promise.resolve('words'), onAnswer })} />)
    await userEvent.type(box(), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe('That answer could not be read.')
  })

  it('no-key', () => {
    render(<PlanUpdateAsk {...props()} />)
    expect(screen.queryByRole('button', { name: 'Send to Gemini' })).toBeNull()
    expect(screen.getByText(NO_KEY).className).toBe('hint')
  })

  it('answer', async () => {
    const onAnswer = vi.fn(() => 'Not a plan.')
    render(<PlanUpdateAsk {...props({ onAnswer })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Read the answer' }))
    expect(screen.getByRole('status').textContent).toBe(NEED_ANSWER)
    expect(onAnswer).not.toHaveBeenCalled()
    await userEvent.click(screen.getByLabelText("The AI's answer"))
    await userEvent.paste('{"items":[]}')
    await userEvent.click(screen.getByRole('button', { name: 'Read the answer' }))
    expect(onAnswer).toHaveBeenCalledWith('{"items":[]}', 'the answer you pasted')
    expect(screen.getByRole('alert').textContent).toBe('Not a plan.')
  })

  it('messages: none at first', () => {
    render(<PlanUpdateAsk {...props()} />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('ids', () => {
    const { container } = render(<PlanUpdateAsk {...props({ askGemini: () => Promise.resolve('') })} />)
    expect(Array.from(container.querySelectorAll('[id]')).map((e) => e.id)).toEqual(['plan-update-request', 'plan-update-answer'])
    for (const label of ['Day', 'Exercise', 'New plan', 'What would you like?']) expect(screen.queryByLabelText(label)).toBeNull()
  })
})
