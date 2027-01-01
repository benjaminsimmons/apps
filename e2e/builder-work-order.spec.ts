import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: a work order on each task (roles, stage, agent per step, checks, cost)".
test('a work order a runner writes to its copy shows in Task details, with the stage worked out from it', async ({ page }) => {
  await useFolder(page)
  // A stage written on the task is ignored: Planner works it out.
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'w', title: 'Add the Agents page', stage: 'approved', work: reviewedWork })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./builder/#/builder/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Work order' })
  await expect(panel.getByText('Stage: Waiting for you')).toBeVisible()
  await expect(panel.getByRole('definition')).toHaveText(['Qwen', 'Claude'])
  await expect(panel.getByRole('term')).toHaveText(['Writing the code', 'Testing'])
  await expect(panel.getByRole('listitem')).toHaveText([
    'Writing the code: Qwen, passed, 2 attempts, 14 minutes', 'Testing: Claude, passed, 1 attempt, 3 minutes', 'vitest: passed', 'on the test site: passed'])
  await expect(panel.getByText('Claude 1,200 tokens, Gemini 300 tokens, Qwen 14 minutes')).toBeVisible()

  // It is still there when the page loads again and merges the copy in once more; the address keeps the task open.
  await page.reload()
  await expect(page.getByRole('region', { name: 'Work order' }).getByText('Stage: Waiting for you')).toBeVisible()
})

// "Planner: send back cards that needed no approval from the task's work order".
test('cards Claude wrote, which needed no approval, are sent back from the work order and the stage becomes cards', async ({ page }) => {
  await useFolder(page)
  const at = reviewedWork.steps[0].at
  const work = {
    roles: { cards: 'claude', build: 'qwen' }, checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 3 },
    steps: [{ role: 'cards', agent: 'claude', attempts: 1, minutes: 2, result: 'passed', at },
      { role: 'build', agent: 'qwen', attempts: 1, minutes: 3, result: 'passed', at }],
    documents: [{ type: 'cards', round: 1, body: 'The card for the Agents page.\nIts tests check each role.', submittedAt: at, by: 'claude' }],
  }
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'c', title: 'Add the Agents page', work })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/waiting')
  await expect(page.getByRole('link', { name: 'Review: Add the Agents page' })).toHaveCount(0)   // not waiting on Ben

  await page.goto('./builder/#/builder/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Work order' })
  await expect(panel.getByText('Stage: Test')).toBeVisible()
  await panel.getByRole('link', { name: 'Review the cards, round 1: approve or send back' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Review: Add the Agents page' })).toBeVisible()
  await page.getByRole('button', { name: 'Comment on line 2' }).click()
  await page.getByLabel('Your comment on line 2').fill('Test the switch too.')
  await page.getByRole('button', { name: 'Save comment' }).click()
  await page.getByRole('button', { name: 'Send back' }).click()

  await page.goto('./builder/#/builder/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Work order' }).getByText('Stage: Writing the brief')).toBeVisible()
})
