// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReadinessCheck } from '../src/builder/ReadinessCheck.tsx'
import type { Readiness } from '../src/planner/readiness.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
const hint = 'Google is sent the task\'s title, list, notes, "Done when", due date, priority, Focus plan, size and steps, with the images and files attached to it that Gemini can read: pictures, PDFs and text files. Answer its questions in the notes and check again; press Start work once it finds none.'
const questions: Readiness = { ready: false, questions: ['Which shop?', 'Why now?'] }

describe('ReadinessCheck', () => {
  it('ask: the button and what is sent; off while Gemini answers, then "Check again"', async () => {
    let answer: (r: Readiness | null) => void = () => undefined
    const onCheck = vi.fn(() => new Promise<Readiness | null>((resolve) => { answer = resolve }))
    render(<ReadinessCheck onCheck={onCheck} onAddQuestions={() => true} />)
    const region = screen.getByRole('region', { name: 'Readiness check' })
    expect(region.querySelector('p.hint')?.textContent).toBe(hint)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    expect(onCheck).toHaveBeenCalledTimes(1)
    expect((screen.getByRole('button', { name: 'Gemini is checking…' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('Reading the task\'s files, then asking Gemini…')
    answer({ ready: true })
    expect(await screen.findByRole('button', { name: 'Check again with Gemini' })).toBeTruthy()
  })
  it('status: a ready task says so, with no questions', async () => {
    render(<ReadinessCheck onCheck={() => Promise.resolve({ ready: true })} onAddQuestions={() => true} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    expect(await screen.findByText('Gemini finds this task ready: it says what to do, why, and when it is done.')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Open questions' })).toBeNull()
  })
  it('questions: listed, with a button that adds them to the notes and then goes', async () => {
    const onAddQuestions = vi.fn(() => true)
    render(<ReadinessCheck onCheck={() => Promise.resolve(questions)} onAddQuestions={onAddQuestions} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    expect(await screen.findByRole('heading', { name: 'Open questions' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Which shop?', 'Why now?'])
    expect(screen.getByText('Answer them in the notes, then check again.')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('')
    await userEvent.click(screen.getByRole('button', { name: 'Add the questions to the notes' }))
    expect(onAddQuestions).toHaveBeenCalledWith(['Which shop?', 'Why now?'])
    expect(screen.getByRole('status').textContent).toBe('The questions are at the end of the notes.')
    expect(screen.queryByRole('button', { name: 'Add the questions to the notes' })).toBeNull()
  })
  it('add: when the notes cannot take them, the button stays and says so', async () => {
    render(<ReadinessCheck onCheck={() => Promise.resolve(questions)} onAddQuestions={() => false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add the questions to the notes' }))
    expect(screen.getByRole('status').textContent).toBe('App Builder could not add the questions to the notes.')
    expect(screen.getByRole('button', { name: 'Add the questions to the notes' })).toBeTruthy()
  })
  it('status: an unreadable answer and a failure are said, and the button comes back', async () => {
    const { unmount } = render(<ReadinessCheck onCheck={() => Promise.resolve(null)} onAddQuestions={() => true} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    expect(await screen.findByText("Gemini's answer could not be read. Try again.")).toBeTruthy()
    unmount()
    render(<ReadinessCheck onCheck={() => Promise.reject(new Error('Could not reach Gemini. Check your internet connection and try again.'))} onAddQuestions={() => true} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    expect(await screen.findByText('Could not reach Gemini. Check your internet connection and try again.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Check again with Gemini' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('questions: a new check drops the last one\'s questions', async () => {
    const answers: Readiness[] = [questions, { ready: true }]
    render(<ReadinessCheck onCheck={() => Promise.resolve(answers.shift() ?? { ready: true })} onAddQuestions={() => true} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check this task is ready with Gemini' }))
    await screen.findByRole('heading', { name: 'Open questions' })
    await userEvent.click(screen.getByRole('button', { name: 'Check again with Gemini' }))
    await screen.findByText('Gemini finds this task ready: it says what to do, why, and when it is done.')
    expect(screen.queryByRole('heading', { name: 'Open questions' })).toBeNull()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
