import { test, expect } from '@playwright/test'

test('the page for AI assistants links to Change in bulk, and the link opens it', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', (route) => route.abort())
  await page.goto('./planner/#/planner/for-ai')
  await page.getByRole('link', { name: 'Change in bulk (with a Gemini key)' }).click()
  await expect(page).toHaveURL(/#\/planner\/bulk$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Change in bulk' })).toBeVisible()
  await expect(page.getByLabel('What should change?')).toBeVisible()
})

test("Planner: publish the way of working with Claude in each release: the site serves the planner-workflow skill, and the page for AI assistants links it", async ({ page, request }) => {
  await page.goto('./planner/#/planner/for-ai')
  const link = page.getByRole('link', { name: 'Download the way of working with Claude (workflow/SKILL.md, the planner-workflow skill)' })
  const href = await link.getAttribute('href')
  expect(href).toMatch(/claude\/workflow\/SKILL\.md$/)
  const served = await request.get(new URL(href ?? '', page.url()).href)
  expect(served.ok()).toBe(true)
  const text = await served.text()
  expect(text).toMatch(/^---\nname: planner-workflow\n/)
  expect(text).toContain('# Plan and build with Claude through Planner')
})
