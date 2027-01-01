import { test, expect } from '@playwright/test'
import { addAgentTask, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: an agent scoreboard and monthly cost per role from the runners' logs".
test('Ben sees this month\'s passes, tries and tokens per agent and role on the Agents page', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  const now = new Date().toISOString()
  const step = (role: string, agent: string, result: string, more: Record<string, number> = {}) => ({ role, agent, attempts: 1, minutes: 3, result, at: now, ...more })
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the scoreboard', work: {
    roles: { build: 'qwen', review: 'claude' }, checks: [], documents: [], cost: { claudeTokens: 1500, geminiTokens: 0, qwenMinutes: 6 },
    steps: [step('build', 'qwen', 'failed', { attempts: 2, qwenTokens: 4000 }), step('build', 'qwen', 'passed', { qwenTokens: 2500 }),
      step('review', 'claude', 'passed', { claudeTokens: 1500, claudeInputTokens: 1200, claudeOutputTokens: 300, claudeCacheReadTokens: 90000 })],
  } })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/agents')
  const board = page.getByRole('table', { name: 'This month by agent and role' })
  await expect(board.locator('tbody tr')).toHaveText([/^QwenWriting the code136,500$/, /^ClaudeReview111,500$/])
})
