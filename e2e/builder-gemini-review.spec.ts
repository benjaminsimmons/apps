import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: Gemini reviews a task's branch diff". GitHub and Gemini are both mocked: nothing leaves the test.
const REPO = 'https://api.github.com/repos/octo-org/planner'
const task = async (page: Page, id: string) => (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === id)

test('Gemini reviews a task\'s branch diff read from public GitHub with no token, and its findings become the next build review', async ({ page }) => {
  const github: { url: string; auth: string | undefined }[] = []
  const asked: string[] = []
  await page.route('https://api.github.com/**', async (route) => {
    const url = route.request().url()
    github.push({ url, auth: route.request().headers().authorization })
    const body = url === REPO ? { default_branch: 'integration' }
      : { files: [{ filename: 'src/planner/AgentsPage.tsx', status: 'added', additions: 1, deletions: 0, patch: '@@ -0,0 +1 @@\n+export const cap = 0' }] }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = '- src/planner/AgentsPage.tsx: the cap is never saved.'
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })

  await useFolder(page)
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Repository', { exact: true }).fill('octo-org/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'w', title: 'Add the Agents page', branch: 'ai-dev-planner', work: reviewedWork })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./builder/#/builder/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  const review = page.getByRole('region', { name: 'Gemini\'s review of the branch' })
  await review.getByRole('button', { name: 'Review the branch with Gemini' }).click()
  await expect(review.getByRole('status')).toHaveText('Gemini\'s findings are saved on the task.')

  // GitHub was read with no token, the branch against the default branch, and Gemini was sent the diff.
  expect(github.map((g) => g.url)).toEqual([REPO, REPO + '/compare/integration...ai-dev-planner'])
  expect(github.every((g) => g.auth === undefined)).toBe(true)
  expect(asked).toHaveLength(1)
  expect(asked[0]).toContain('+export const cap = 0')
  expect(asked[0]).toContain('Task: Add the Agents page')

  // The findings are saved in Ben's file as round 2 of the build review, by Gemini, and show on Waiting for you.
  await expect.poll(async () => (await task(page, 'w'))?.work.documents.at(-1)).toMatchObject(
    { type: 'build review', round: 2, by: 'gemini', body: '- src/planner/AgentsPage.tsx: the cap is never saved.' })
  await page.goto('./builder/#/builder/waiting')
  const item = page.getByRole('article', { name: 'Add the Agents page' })
  await expect(item.getByText('Build review, round 2, by Gemini')).toBeVisible()
  await item.getByRole('link', { name: 'Review: Add the Agents page' }).click()
  await expect(page.getByText('src/planner/AgentsPage.tsx: the cap is never saved.')).toBeVisible()
})
