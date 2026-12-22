import { describe, expect, it } from 'vitest'
import { notesPrompt, parseNotes } from '../src/planner/suggestNotes.ts'
import { stepsPrompt } from '../src/planner/suggest.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner suggestNotes', () => {
  it('prompt', () => {
    const d = sampleData([sampleTask('a', 'tasks', { title: 'Move house' })])
    expect(notesPrompt(d.tasks[0], d)).toBe([
      'Write notes and steps for this task, starting from its name.',
      'Reply with JSON only, in this form: {"notes": "...", "steps": ["...", "..."]}',
      'notes: 2 to 5 short sentences on what the task involves and what to check or have ready, in plain text. Do not repeat what its notes already say.',
      'steps: 3 to 7 short, practical steps, in order.',
      'Task: Move house', 'List: Tasks',
    ].join('\n'))
  })
  it('prompt-whole-task', () => {
    // The task's details are the same lines "Suggest steps" sends, so both helpers tell Gemini the same about a task.
    const full = sampleTask('b', 'shop', { title: 'Weekly shop', notes: 'Use the list', doneWhen: 'Fridge full', steps: [{ id: 's1', title: 'Check fridge', done: true }] })
    const d = sampleData([full])
    const lines = notesPrompt(full, d).split('\n')
    expect(lines[3]).toBe('steps: up to 5 more short, practical steps, in order. Do not repeat the steps it already has.')
    expect(lines.slice(4)).toEqual(stepsPrompt(full, d, false).split('\n').slice(2))
    expect(lines).toContain('Notes: Use the list')
    expect(lines).toContain('- Check fridge (done)')
  })
  it('parse', () => {
    expect(parseNotes('{"notes": " Pack early. ", "steps": ["Book van", " ", "Label boxes"]}'))
      .toEqual({ notes: 'Pack early.', steps: ['Book van', 'Label boxes'] })
    // A fenced answer, and words around the JSON, are read too.
    expect(parseNotes('Here you go:\n```json\n{"notes": "N", "steps": ["1. S"]}\n```')).toEqual({ notes: 'N', steps: ['S'] })
    // Only notes, or only steps.
    expect(parseNotes('{"notes": "Only notes"}')).toEqual({ notes: 'Only notes', steps: [] })
    expect(parseNotes('{"steps": ["A"], "notes": 5}')).toEqual({ notes: '', steps: ['A'] })
  })
  it('parse-limits', () => {
    const got = parseNotes(JSON.stringify({ notes: 'n'.repeat(2500), steps: Array.from({ length: 12 }, (_, i) => `s${i}`.padEnd(300, 'x')) }))
    expect(got?.notes).toHaveLength(2000)
    expect(got?.steps).toHaveLength(10)
    expect(got?.steps[0]).toHaveLength(200)
    expect(parseNotes(JSON.stringify({ notes: 'a', steps: ['ok', 3, null] }))?.steps).toEqual(['ok'])
  })
  it('parse-unreadable', () => {
    expect(parseNotes('')).toBeNull()
    expect(parseNotes('Pack early and book a van.')).toBeNull()
    expect(parseNotes('{"notes": ')).toBeNull()
    expect(parseNotes('["a"]')).toBeNull()
    expect(parseNotes('{"notes": " ", "steps": []}')).toBeNull()
  })
})
