import { test, expect } from '@playwright/test'
import { addAgentTask, readJson, reviewedWork, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Build queue: work orders approved on the test site are queued for release to main, with one approval for the release".
// Only Planner's side: the runner's release is faked in spec/test_main_release.py, and nothing here reaches main.
const RELEASED = { ...reviewedWork, checks: [{ name: 'released', passed: true, at: '2027-03-05T10:00:00.000Z', output: 'test build 2400' }] }

test('Ben approves the release to main once, for every task released on the test site', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'r1', title: 'First released task', done: true, completedAt: '2027-03-05T10:00:00.000Z', work: RELEASED })
  await addAgentTask(page, 'planner-claude.json', { id: 'r2', title: 'Second released task', done: true, completedAt: '2027-03-05T10:00:00.000Z', work: RELEASED })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/waiting')

  const region = page.getByRole('region', { name: 'Release to main (2)' })
  await expect(region.getByRole('listitem')).toHaveText(['First released task', 'Second released task'])
  await region.getByRole('button', { name: 'Approve the release to main' }).click()
  await expect(region.getByText('Approved: the runner releases it to main on its next pass.')).toBeVisible()
  await expect.poll(async () => typeof (await readJson(page, 'planner.json')).settings.agents?.mainReleaseApprovedAt).toBe('string')
})
