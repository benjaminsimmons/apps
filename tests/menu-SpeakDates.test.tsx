// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { SpokenDate } from '../src/menu/phrase.ts'
import { ADD_KEY, CANNOT_LISTEN, NONE_FOUND, SAY_FIRST, SpeakDates, type SpeakDatesProps } from '../src/menu/SpeakDates.tsx'
import type { Listener } from '../src/shared/speech.ts'

interface FakeListener extends Listener {
  heard: (text: string) => void
  failed: (message: string) => void
  ended: () => void
  starts: number
  stops: number
}
function fakeListener(): FakeListener {
  const f: FakeListener = {
    heard: () => undefined, failed: () => undefined, ended: () => undefined, starts: 0, stops: 0,
    start(onText: (text: string) => void, onError: (message: string) => void, onEnd: () => void): void {
      f.starts += 1
      f.heard = onText
      f.failed = onError
      f.ended = onEnd
    },
    stop(): void { f.stops += 1 },
  }
  return f
}
const TODAY = '2026-12-28'
const props = (extra: Partial<SpeakDatesProps> = {}): SpeakDatesProps => ({ listener: fakeListener(), readWithAi: null, today: TODAY, onRead: vi.fn(), ...extra })
const box = (): HTMLTextAreaElement => screen.getByLabelText('Foods and their dates') as HTMLTextAreaElement
const typeAndRead = async (text: string): Promise<void> => {
  await userEvent.click(box())
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: 'Read the dates' }))
}

describe('SpeakDates', () => {
  it('box', () => {
    const { container } = render(<SpeakDates {...props()} />)
    const div = container.querySelector('div.speak')
    expect(Array.from(div?.children ?? []).map((e) => e.tagName + (e.className === '' ? '' : '.' + e.className))).toEqual(['BUTTON', 'DIV.field', 'P.hint', 'BUTTON.secondary'])
  })
  it('listen', async () => {
    const listener = fakeListener()
    const onRead = vi.fn()
    const { unmount } = render(<SpeakDates {...props({ listener, onRead })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Speak the dates' }))
    expect(listener.starts).toBe(1)
    expect(screen.getByRole('button', { name: 'Stop listening' })).toBeTruthy()
    act(() => listener.heard('mince meat 1st Jan, chicken 2nd Jan'))
    expect(box().value).toBe('mince meat 1st Jan, chicken 2nd Jan')
    expect(onRead).toHaveBeenCalledWith([{ item: 'mince meat', date: '2027-01-01' }, { item: 'chicken', date: '2027-01-02' }])
    await userEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
    expect(listener.stops).toBe(1)
    act(() => listener.ended())
    expect(screen.getByRole('button', { name: 'Speak the dates' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Speak the dates' }))
    act(() => listener.failed('The microphone is blocked.'))
    expect(screen.getByRole('alert').textContent).toBe('The microphone is blocked.')
    unmount()
    render(<SpeakDates {...props({ listener: null })} />)
    expect(screen.getByText(CANNOT_LISTEN)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Speak the dates' })).toBeNull()
  })
  it('typed', async () => {
    const { container } = render(<SpeakDates {...props()} />)
    expect(box().id).toBe('spoken')
    expect(box().getAttribute('rows')).toBe('3')
    expect(container.querySelector('p.hint')?.textContent).toBe('For example: mince meat 1st Jan, chicken 2nd Jan')
    await typeAndRead('cheese sometime')
    expect(screen.getByRole('alert')).toBeTruthy()
    await userEvent.type(box(), 's')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(container.querySelector('.left-over')).toBeNull()
    expect(screen.queryByText(ADD_KEY)).toBeNull()
  })
  it('read', async () => {
    const onRead = vi.fn()
    render(<SpeakDates {...props({ onRead })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Read the dates' }))
    expect(screen.getByRole('alert').textContent).toBe(SAY_FIRST)
    await typeAndRead('yoghurt tomorrow')
    expect(onRead).toHaveBeenCalledWith([{ item: 'yoghurt', date: '2026-12-29' }])
    expect(screen.queryByRole('alert')).toBeNull()
    await userEvent.clear(box())
    await typeAndRead('cheese sometime')
    expect(screen.getByRole('alert').textContent).toBe(NONE_FOUND)
    expect(onRead).toHaveBeenCalledTimes(1)
  })
  it('left-over', async () => {
    const onRead = vi.fn()
    const { container } = render(<SpeakDates {...props({ onRead })} />)
    await typeAndRead('eggs, chicken 2nd Jan')
    expect(container.querySelector('p.left-over')?.textContent).toBe('No date heard for: eggs')
    expect(onRead).toHaveBeenCalledWith([{ item: 'chicken', date: '2027-01-02' }])
  })
  it('gemini', async () => {
    const onRead = vi.fn()
    let answer: (found: SpokenDate[]) => void = () => undefined
    const readWithAi = vi.fn<(text: string) => Promise<SpokenDate[]>>(() => new Promise<SpokenDate[]>((resolve) => { answer = resolve }))
    const { container, unmount } = render(<SpeakDates {...props({ onRead, readWithAi })} />)
    await typeAndRead('the mince is good till new years day')
    const ask = screen.getByRole('button', { name: 'Ask Gemini to read it' })
    expect(ask.className).toBe('secondary')
    await userEvent.click(ask)
    expect(readWithAi).toHaveBeenCalledWith('the mince is good till new years day')
    expect((screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement).disabled).toBe(true)
    await act(async () => { answer([{ item: 'mince', date: '2027-01-01' }]) })
    expect(onRead).toHaveBeenCalledWith([{ item: 'mince', date: '2027-01-01' }])
    expect(screen.queryByRole('button', { name: 'Ask Gemini to read it' })).toBeNull()
    expect(container.querySelector('p.left-over')).toBeNull()
    unmount()
    const failing = vi.fn<(text: string) => Promise<SpokenDate[]>>(async () => { throw new Error('Gemini is busy.') })
    render(<SpeakDates {...props({ readWithAi: failing })} />)
    await typeAndRead('mince good till new years')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini to read it' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Gemini is busy.'))
  })
  it('gemini-without-key', async () => {
    render(<SpeakDates {...props({ readWithAi: null })} />)
    await typeAndRead('eggs, chicken 2nd Jan')
    expect(screen.getByText(ADD_KEY)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini to read it' })).toBeNull()
  })
  it('problem', async () => {
    const { container } = render(<SpeakDates {...props()} />)
    await typeAndRead('cheese sometime')
    expect(container.querySelector('div.speak')?.lastElementChild).toBe(screen.getByRole('alert'))
    expect(screen.getByRole('alert').className).toBe('message')
  })
})
