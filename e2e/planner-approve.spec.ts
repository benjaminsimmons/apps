import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: approve or send back from Waiting for Ben".
const decisions = async (page: Page, id: string) =>
  (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === id)?.decisions ?? []

test('Ben approves one finished task and sends another back with a comment, from Waiting for you', async ({ page }) => {
  await useFolder(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work: reviewedWork })
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'b', title: 'Add the low switch', work: reviewedWork })
  await page.getByRole('button', { name: 'Refresh' }).click()

  await page.goto('./#/planner/waiting')
  const work = page.getByRole('region', { name: 'Work to approve (2)' })
  const first = work.getByRole('article', { name: 'Add the Agents page' })
  await expect(first.getByText('vitest: passed')).toBeVisible()
  await expect(first.getByRole('heading', { name: 'Build review, round 1, by Gemini' })).toBeVisible()
  await expect(first.getByText('The switch saves at once.')).toBeVisible()
  await expect(first.getByRole('listitem')).toHaveText(['vitest: passed', 'on the test site: passed', 'Open Settings.', 'Press Agents.', 'You should see each role.'])

  // Approve: the decision goes into Ben's own file, tied to the review's text, and the task leaves the list.
  await first.getByRole('button', { name: 'Approve: Add the Agents page' }).click()
  await expect(page.getByRole('region', { name: 'Work to approve (1)' })).toBeVisible()
  await expect.poll(async () => (await decisions(page, 'a')).map((d: { answer: string, round: number }) => [d.answer, d.round])).toEqual([['approve', 1]])

  // Send back takes a comment.
  const second = page.getByRole('article', { name: 'Add the low switch' })
  await second.getByRole('button', { name: 'Send back: Add the low switch' }).click()
  await second.getByLabel('What should change: Add the low switch').fill('Put the switch at the top of the page.')
  await second.getByRole('button', { name: 'Send back', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Work to approve (0)' })).toBeVisible()
  await expect(page.getByText('Nothing is waiting for you.')).toBeVisible()
  await expect.poll(async () => (await decisions(page, 'b')).map((d: { answer: string, comments: { comment: string }[] }) => [d.answer, d.comments[0].comment]))
    .toEqual([['send back', 'Put the switch at the top of the page.']])

  // Each task's stage follows from the decision, after a reload merges the copy in again.
  await page.goto('./#/planner/list/' + listId + '?task=a')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Work order' }).getByText('Stage: Approved')).toBeVisible()
  await page.goto('./#/planner/list/' + listId + '?task=b')
  await expect(page.getByRole('region', { name: 'Work order' }).getByText('Stage: Sent back')).toBeVisible()
})
