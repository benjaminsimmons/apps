import { test, expect } from '@playwright/test'
import { addAgentTask, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: post work orders as GitHub issues for runners that cannot reach Drive". GitHub is mocked: nothing leaves the test.
test('a task\'s work order is posted as a GitHub issue with a token used for that post only', async ({ page }) => {
  const posts: { auth: string | undefined; body: { title: string; body: string } }[] = []
  await page.route('https://api.github.com/**', async (route) => {
    posts.push({ auth: route.request().headers().authorization, body: JSON.parse(route.request().postData() ?? '{}') })
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ number: 12, html_url: 'https://github.com/octo-org/planner/issues/12' }) })
  })
  await useFolder(page)
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Repository', { exact: true }).fill('octo-org/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'w', title: 'Add the Agents page', notes: 'Use the defaults.', work: reviewedWork })
  await page.getByRole('button', { name: 'Sync now' }).click()

  await page.goto('./builder/#/builder/list/' + listId)
  await page.getByRole('button', { name: 'Add the Agents page', exact: true }).click()
  const box = page.getByRole('region', { name: 'Post for a runner that cannot reach Drive' })
  await expect(box.getByRole('link', { name: 'Open it as a new GitHub issue' })).toHaveAttribute('href', /^https:\/\/github\.com\/octo-org\/planner\/issues\/new\?/)
  await box.getByLabel('GitHub token, for this post only (never saved)').fill('made-up-test-token')
  await box.getByRole('button', { name: 'Post as a GitHub issue' }).click()
  await expect(box.getByRole('status')).toHaveText('Posted as issue #12. Open the issue')

  expect(posts).toHaveLength(1)
  expect(posts[0].auth).toBe('Bearer made-up-test-token')
  expect(posts[0].body.title).toBe('Work order: Add the Agents page')
  const block = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(posts[0].body.body)![1])
  expect(block).toEqual({ task: 'Add the Agents page', notes: 'Use the defaults.', work: reviewedWork })
  await expect(box.getByLabel('GitHub token, for this post only (never saved)')).toHaveValue('')
  expect(await page.evaluate(() => JSON.stringify(window.localStorage))).not.toContain('made-up-test-token')
})
