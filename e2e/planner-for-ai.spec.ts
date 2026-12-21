import { test, expect } from '@playwright/test'

test('the page for AI assistants links to Change in bulk, and the link opens it', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', (route) => route.abort())
  await page.goto('./#/planner/for-ai')
  await page.getByRole('link', { name: 'Change in bulk (with a Gemini key)' }).click()
  await expect(page).toHaveURL(/#\/planner\/bulk$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Change in bulk' })).toBeVisible()
  await expect(page.getByLabel('What should change?')).toBeVisible()
})
