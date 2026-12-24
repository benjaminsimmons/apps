import { describe, expect, it } from 'vitest'
import { scoreboard } from '../src/planner/scoreboard.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { step, work } from './planner-work-fixtures.ts'

// "Planner: an agent scoreboard and monthly cost per role from the runners' logs": worked out from the work orders' steps,
// the same records the runner log holds, since Planner cannot read a file on the Mac.
const NOW = new Date('2027-03-20T10:00:00Z')
const at = (iso: string) => ({ at: iso })

describe('planner scoreboard', () => {
  it('month: per agent and role, this month\'s passes, tries and tokens, in role order', () => {
    const a = sampleTask('a', 'tasks', { work: work({ steps: [
      step('build', 'qwen', 'failed', { attempts: 2, qwenTokens: 5000 }),
      step('build', 'qwen', 'passed', { attempts: 1, qwenTokens: 3000 }),
      step('review', 'claude', 'passed', { claudeTokens: 1200 }),
      step('build', 'qwen', 'passed', { ...at('2027-02-27T10:00:00.000Z'), qwenTokens: 9999 }),   // last month
    ] }) })
    const b = sampleTask('b', 'tasks', { work: work({ steps: [step('cards', 'gemini', 'handed off'), step('cards', 'claude', 'passed', { claudeTokens: 800 })] }) })
    expect(scoreboard(sampleData([a, b]), NOW)).toEqual([
      { role: 'cards', agent: 'claude', passes: 1, tries: 1, tokens: 800 },
      { role: 'cards', agent: 'gemini', passes: 0, tries: 1, tokens: 0 },
      { role: 'build', agent: 'qwen', passes: 1, tries: 3, tokens: 8000 },
      { role: 'review', agent: 'claude', passes: 1, tries: 1, tokens: 1200 },
    ])
  })
  it('gemini ("Planner: the scoreboard shows no tokens for Gemini"): a Gemini step\'s tokens count on its row', () => {
    const a = sampleTask('a', 'tasks', { work: work({ steps: [step('test', 'gemini', 'passed', { geminiTokens: 4321 }), step('test', 'gemini', 'failed', { geminiTokens: 79 })] }) })
    expect(scoreboard(sampleData([a]), NOW)).toEqual([{ role: 'test', agent: 'gemini', passes: 1, tries: 2, tokens: 4400 }])
  })
  it('none: no steps this month, or only deleted tasks, gives no rows', () => {
    const gone = sampleTask('a', 'tasks', { deleted: true, work: work({ steps: [step('build', 'qwen')] }) })
    expect(scoreboard(sampleData([gone, sampleTask('b', 'tasks')]), NOW)).toEqual([])
  })
})
