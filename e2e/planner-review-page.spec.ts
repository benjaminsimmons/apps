import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readFile, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: a review page with a comment on each line".
const decisions = async (page: Page, id: string) =>
  JSON.parse(await readFile(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === id)?.decisions ?? []

test('Ben comments on one line of a review, with Approve off while he types, and sends it back from the review page', async ({ page }) => {
  await useFolder(page)
  const review = { ...reviewedWork.documents[0], body: 'The Agents page lists each role.\nChoice: Where does the switch go? Default: at the top\nThe switch saves at once.' }
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add the Agents page', work: { ...reviewedWork, documents: [review, reviewedWork.documents[1]] } })
  await page.getByRole('button', { name: 'Refresh' }).click()

  await page.goto('./#/planner/waiting')
  await page.getByRole('link', { name: 'Review line by line: Add the Agents page' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Review: Add the Agents page' })).toBeVisible()
  const lines = page.getByRole('list', { name: 'The document, line by line' })
  await expect(lines.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText('If you say nothing: at the top')).toBeVisible()

  const approve = page.getByRole('button', { name: 'Approve' })
  await expect(approve).toBeEnabled()
  await page.getByRole('button', { name: 'Comment on line 3' }).click()
  await page.getByLabel('Your comment on line 3').fill('It should say Saved when it saves.')
  await expect(approve).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Send back' })).toBeDisabled()
  await page.getByRole('button', { name: 'Save comment' }).click()
  await expect(page.getByText('Your comment: It should say Saved when it saves.')).toBeVisible()
  await expect(approve).toBeEnabled()

  await page.getByRole('button', { name: 'Send back' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Waiting for Ben' })).toBeVisible()
  await expect.poll(async () => (await decisions(page, 'a')).map((d: { answer: string, comments: unknown }) => [d.answer, d.comments])).toEqual([
    ['send back', [{ line: 3, text: 'The switch saves at once.', comment: 'It should say Saved when it saves.' }]]])
})
