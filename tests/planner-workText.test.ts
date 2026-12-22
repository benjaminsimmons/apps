import { describe, expect, it } from 'vitest'
import { agentName, checkText, costText, documentLines, stepText, STAGE_NAMES } from '../src/planner/workText.ts'
import { step } from './planner-work-fixtures.ts'

describe('planner work order words', () => {
  it('agents: known agents by name, any other as written', () => {
    expect(['claude', 'claude-cloud', 'qwen', 'gemini', 'copilot'].map(agentName)).toEqual(['Claude', 'Claude in the cloud', 'Qwen', 'Gemini', 'copilot'])
  })
  it('step: role, agent, result, attempts and minutes, then the note', () => {
    expect(stepText(step('build', 'qwen', 'passed', { attempts: 2, minutes: 14 }))).toBe('Typing the code: Qwen, passed, 2 attempts, 14 minutes')
    expect(stepText(step('fix', 'claude', 'handed off', { attempts: 1, minutes: 1, note: 'needs Ben' }))).toBe('Fixing: Claude, handed off, 1 attempt, 1 minute: needs Ben')
  })
  it('check-cost-stage: a check, the cost and the stage names', () => {
    expect([checkText({ name: 'tsc', passed: true, at: '' }), checkText({ name: 'e2e', passed: false, at: '' })]).toEqual(['tsc: passed', 'e2e: failed'])
    expect(costText({ claudeTokens: 1200, geminiTokens: 300, qwenMinutes: 1 })).toBe('Claude 1,200 tokens, Gemini 300 tokens, Qwen 1 minute')
    expect(STAGE_NAMES['waiting for Ben']).toBe('Waiting for Ben')
  })
  it('lines: a document\'s lines are its text split at each line break', () => {
    expect(documentLines('One\nTwo\r\nThree')).toEqual(['One', 'Two', 'Three'])
  })
})
