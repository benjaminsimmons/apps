import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: a work order on each task (roles, stage, agent per step, checks, cost)".
test('a work order a runner writes to its copy shows in Task details, with the stage worked out from it', async ({ page }) => {
  await useFolder(page)
  // A stage written on the task is ignored: Planner works it out.
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'w', title: 'Add the Agents page', stage: 'approved', work: reviewedWork })
  await page.getByRole('button', { name: 'Refresh' }).click()

  await page.goto('./#/planner/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Work order' })
  await expect(panel.getByText('Stage: Waiting for you')).toBeVisible()
  await expect(panel.getByRole('definition')).toHaveText(['Qwen', 'Claude'])
  await expect(panel.getByRole('term')).toHaveText(['Typing the code', 'Testing'])
  await expect(panel.getByRole('listitem')).toHaveText([
    'Typing the code: Qwen, passed, 2 attempts, 14 minutes', 'Testing: Claude, passed, 1 attempt, 3 minutes', 'vitest: passed'])
  await expect(panel.getByText('Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes')).toBeVisible()

  // It is still there when the page loads again and merges the copy in once more; the address keeps the task open.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Work order' }).getByText('Stage: Waiting for you')).toBeVisible()
})
