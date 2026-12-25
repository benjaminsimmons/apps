import { describe, expect, it } from 'vitest'
import { AI_TASKS, AI_TASK_LABELS, buildPrompt, type PromptInput } from '../src/shared/aiPrompt.ts'

const URL = 'https://example.test/apps/schemas/exercise.schema.json'
const input = (over: Partial<PromptInput> = {}): PromptInput => ({
  appName: 'Exercise planner', task: 'change-data', request: '  Make it easier this week.  ', schemaUrl: URL, context: [], ...over,
})

describe('aiPrompt', () => {
  it('tasks', () => {
    expect(AI_TASKS).toEqual(['import-file', 'change-data', 'review-progress', 'build-screen'])
    expect(AI_TASK_LABELS).toEqual({
      'import-file': 'Make a file to import', 'change-data': 'Change my data',
      'review-progress': 'Review my progress', 'build-screen': 'Build a screen of my own',
    })
  })

  it('opening, request, format and reply for each task', () => {
    expect(buildPrompt(input({ task: 'import-file' })).split('\n')).toEqual([
      'Write a file for my Exercise planner that I can import.', 'What I asked for:', 'Make it easier this week.',
      'The file format is the JSON Schema at ' + URL + '.', 'Reply with only a JSON object that fits that schema, with no other text.',
    ])
    expect(buildPrompt(input({ task: 'change-data' })).split('\n')[0]).toBe('Change the data from my Exercise planner below, as I ask.')
    expect(buildPrompt(input({ task: 'change-data' })).split('\n')[4]).toBe('Reply with only a JSON object that fits that schema, with no other text. Include every record you change or add, each with every field the schema requires; records you leave out stay as they are.')
    expect(buildPrompt(input({ task: 'review-progress' })).split('\n')).toEqual([
      'Look at my Exercise planner data below and tell me how I am doing.', 'What I asked for:', 'Make it easier this week.',
      'The file format is the JSON Schema at ' + URL + '.', 'Reply in plain words: what went well, what to change, and one thing to do next.',
    ])
    const screen = buildPrompt(input({ task: 'build-screen', appName: 'Menu planner' })).split('\n')
    expect(screen[0]).toBe('Build me a screen of my own for my Menu planner data.')
    expect(screen[4]).toBe('Build it as one self-contained HTML page that opens a file in that format, chosen by me, and changes nothing in it.')
  })

  it('request: a blank request leaves out both lines', () => {
    expect(buildPrompt(input({ request: '   ' })).split('\n')).toEqual([
      'Change the data from my Exercise planner below, as I ask.',
      'The file format is the JSON Schema at ' + URL + '.', 'Reply with only a JSON object that fits that schema, with no other text. Include every record you change or add, each with every field the schema requires; records you leave out stay as they are.',
    ])
  })

  it('context: ticked parts follow in order, blank ones are left out, and nothing ends with a line break', () => {
    const text = buildPrompt(input({ context: [
      { label: 'My preferences', text: ' No running.\n' }, { label: 'Empty', text: '  ' }, { label: 'The plan', text: '{"name":"Knees"}' },
    ] }))
    expect(text.split('\n').slice(5)).toEqual(['--- My preferences ---', 'No running.', '--- The plan ---', '{"name":"Knees"}'])
    expect(text.endsWith('\n')).toBe(false)
    expect(text).not.toContain('\n\n')
  })
  it('schema-text: the schema itself follows the address when given, and nothing when blank', () => {
    const lines = buildPrompt(input({ task: 'change-data', schemaText: '  {"title":"Exercise planner"}  ' })).split('\n')
    expect(lines.slice(3, 6)).toEqual(['The file format is the JSON Schema at ' + input().schemaUrl + '.', 'This is that schema:', '{"title":"Exercise planner"}'])
    expect(lines[6]).toMatch(/^Reply with only a JSON object/)
    expect(buildPrompt(input({ schemaText: '   ' }))).toBe(buildPrompt(input()))
  })
})
