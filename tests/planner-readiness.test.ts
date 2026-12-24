import { describe, expect, it } from 'vitest'
import { QUESTIONS_HEADING, READINESS_MODEL, parseReadiness, questionsNotes, readinessPrompt } from '../src/planner/readiness.ts'
import { GEMINI_MODEL } from '../src/shared/gemini.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
const task = sampleTask('a', 'tasks', { title: 'Fix gate', notes: 'The latch sticks.', doneWhen: 'It shuts.' })
const data = sampleData([task])
const opening = [
  'Check this development task before a developer starts on it. The developer has the code, but knows only what this task, its notes and its attached files say.',
  'It is ready when it says what to do, why, and how to tell it is done. List each open question only the task\'s owner can answer; leave out anything the code can settle.',
  'The notes may hold open questions from an earlier check, under "## Open questions from Gemini", with the owner\'s answers; do not ask an answered one again.',
  'Reply with READY alone when nothing is open. Otherwise reply with one question per line, each starting "- ", and nothing else.',
]

describe('planner readiness', () => {
  it('prompt: the four lines, then the task as "Suggest steps" sends it', () => {
    expect(readinessPrompt(task, data, [], [])).toBe([...opening, 'Task: Fix gate', 'List: Tasks', 'Notes: The latch sticks.', 'Done when: It shuts.'].join('\n'))
  })
  it('files: the names of the files sent, and of those left out', () => {
    expect(readinessPrompt(task, data, ['Wireframe', 'brief.pdf'], ['build.zip']).split('\n').slice(-3)).toEqual([
      'Done when: It shuts.',
      'Attached files, sent with this message: Wireframe, brief.pdf',
      'Attached but not sent (a type Gemini cannot read, or too big): build.zip',
    ])
    expect(readinessPrompt(task, data, [], ['build.zip']).split('\n').at(-1)).toBe('Attached but not sent (a type Gemini cannot read, or too big): build.zip')
    expect(readinessPrompt(task, data, ['a.png'], []).split('\n').at(-1)).toBe('Attached files, sent with this message: a.png')
  })
  it('parse-questions: list lines are the questions, and they win over READY', () => {
    expect(parseReadiness('Two things:\n- Which page?\n2. Why now?\n* **Who** uses it?')).toEqual({ ready: false, questions: ['Which page?', 'Why now?', 'Who uses it?'] })
    expect(parseReadiness('READY\n- Which page?')).toEqual({ ready: false, questions: ['Which page?'] })
    expect(parseReadiness('```\n- One?\n1) Two?\n```')).toEqual({ ready: false, questions: ['One?', 'Two?'] })
    const many = Array.from({ length: 12 }, (_, i) => '- Q' + String(i + 1)).join('\n')
    expect(parseReadiness(many)).toEqual({ ready: false, questions: Array.from({ length: 10 }, (_, i) => 'Q' + String(i + 1)) })
    expect(parseReadiness('- ' + 'x'.repeat(400))).toEqual({ ready: false, questions: ['x'.repeat(299) + '…'] })
  })
  it('parse-ready: READY alone, however it is dressed', () => {
    for (const answer of ['READY', '**Ready.**', '```\nREADY\n```', '\n\n  Ready!  ', '## Ready:']) expect(parseReadiness(answer)).toEqual({ ready: true })
  })
  it('parse-none: anything else cannot be read', () => {
    for (const answer of ['I cannot tell.', '', 'Ready, but check the colours.']) expect(parseReadiness(answer)).toBeNull()
  })
  it('notes: the questions under their heading, one per line', () => {
    expect(QUESTIONS_HEADING).toBe('## Open questions from Gemini')
    expect(questionsNotes(['Which page?', 'Why now?'])).toBe('## Open questions from Gemini\n\n- Which page?\n- Why now?')
  })
  it('model: the app\'s Gemini model until the trial chooses another', () => {
    expect(READINESS_MODEL).toBe(GEMINI_MODEL)
  })
})
