import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: show the walkthrough on Waiting for Ben when it was written before the review".
// The runner's own order: the build passes, the tester writes the walkthrough, then the reviewer sends the build review.
const work = {
  ...reviewedWork,
  steps: [
    { role: 'build', agent: 'qwen', attempts: 1, minutes: 4, result: 'passed', at: '2027-03-05T10:00:00.000Z' },
    { role: 'test', agent: 'gemini', attempts: 1, minutes: 1, result: 'passed', at: '2027-03-05T10:01:00.000Z' },
    { role: 'review', agent: 'claude', attempts: 1, minutes: 1, result: 'passed', at: '2027-03-05T10:02:00.000Z' },
  ],
  documents: [
    { type: 'walkthrough', round: 1, body: 'Open Settings.\nPress Agents.\nYou should see each role.', submittedAt: '2027-03-05T10:01:00.000Z', by: 'gemini' },
    { type: 'build review', round: 1, body: 'The Agents page lists each role.', submittedAt: '2027-03-05T10:02:00.000Z', by: 'claude' },
  ],
}

test('a walkthrough the tester wrote before the review shows on Waiting for Ben', async ({ page }) => {
  await useFolder(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work })
  await page.getByRole('button', { name: 'Refresh' }).click()

  await page.goto('./#/planner/waiting')
  const item = page.getByRole('region', { name: 'Work to approve (1)' }).getByRole('article', { name: 'Add the Agents page' })
  await expect(item.getByRole('heading', { name: 'Build review, round 1, by Claude' })).toBeVisible()
  await expect(item.getByRole('heading', { name: 'Walkthrough: what to open, what to do, what you should see' })).toBeVisible()
  await expect(item.locator('ol.work-walkthrough li')).toHaveText(['Open Settings.', 'Press Agents.', 'You should see each role.'])
})
