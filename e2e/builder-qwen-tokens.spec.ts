import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: show Qwen's tokens on a work order".
test('A work order shows the Qwen tokens each step spent, and Qwen\'s tokens and minutes in its cost', async ({ page }) => {
  await useFolder(page)
  const work = {
    ...reviewedWork,
    steps: [{ ...reviewedWork.steps[0], qwenTokens: 5655 }, { ...reviewedWork.steps[1], claudeTokens: 1200 }],
    cost: { claudeTokens: 1200, geminiTokens: 0, qwenMinutes: 14, qwenTokens: 5655 },
  }
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'q', title: 'Count Qwen\'s tokens', work })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/list/' + listId + '?task=q')
  const order = page.getByRole('region', { name: 'Work order' })
  await expect(order.getByRole('listitem').first()).toHaveText('Writing the code: Qwen, passed, 2 attempts, 14 minutes, 5,655 Qwen tokens')
  await expect(order.getByRole('listitem').nth(1)).toHaveText('Testing: Claude, passed, 1 attempt, 3 minutes, 1,200 Claude tokens')
  await expect(order).toContainText('Claude 1,200 tokens, Gemini 0 tokens, Qwen 5,655 tokens and 14 minutes')
})
