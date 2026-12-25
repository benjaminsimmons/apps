import type { PlannerData, Task } from './types.ts'
import { stepsPrompt } from './suggest.ts'
import { GEMINI_MODEL } from '../shared/gemini.ts'

/** Gemini's verdict on a task: ready, or the questions still open. */
export type Readiness = { ready: true } | { ready: false; questions: string[] }

/** The model the check asks: GEMINI_MODEL until a trial on real tasks chooses another. */
export const READINESS_MODEL: string = GEMINI_MODEL

/** The heading the questions go under, at the end of the task's notes. */
export const QUESTIONS_HEADING = '## Open questions from Gemini'

/** The question asking Gemini whether a development task says what to do, why, and when it is done. */
export function readinessPrompt(task: Task, data: PlannerData, sent: string[], skipped: string[]): string {
  const lines = [
    'Check this development task before a developer starts on it. The developer has the code, but knows only what this task, its notes and its attached files say.',
    'It is ready when it says what to do, why, and how to tell it is done. List each open question only the task\'s owner can answer; leave out anything the code can settle.',
    'The notes may hold open questions from an earlier check, under "' + QUESTIONS_HEADING + '", with the owner\'s answers; do not ask an answered one again.',
    'Reply with READY alone when nothing is open. Otherwise reply with one question per line, each starting "- ", and nothing else.',
    ...stepsPrompt(task, data, false).split('\n').slice(2),
  ]
  if (sent.length > 0) lines.push('Attached files, sent with this message: ' + sent.join(', '))
  if (skipped.length > 0) lines.push('Attached but not sent (a type Gemini cannot read, or too big): ' + skipped.join(', '))
  return lines.join('\n')
}

/** Gemini's verdict from its answer: its questions, READY, or null when it cannot be read. */
export function parseReadiness(answer: string): Readiness | null {
  const lines = answer.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('```'))
  const questions: string[] = []
  for (const line of lines) {
    const found = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
    const text = found === null ? '' : found[1].replaceAll('**', '').trim()
    if (text !== '' && questions.length < 10) questions.push(text.length > 300 ? text.slice(0, 299) + '…' : text)
  }
  if (questions.length > 0) return { ready: false, questions }
  if (lines.length > 0 && lines[0].replace(/[*#.!: ]/g, '').toUpperCase() === 'READY') return { ready: true }
  return null
}

/** The questions as they go at the end of the notes, under their heading. */
export function questionsNotes(questions: string[]): string {
  return QUESTIONS_HEADING + '\n\n' + questions.map((q) => '- ' + q).join('\n')
}
