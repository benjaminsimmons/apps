import { test, expect } from '@playwright/test'

test('a Gemini request (mocked) is listed on the AI usage page with what was sent, the answer and its tokens, and can be cleared', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ candidates: [{ content: { parts: [{ text: '[]' }] } }], usageMetadata: { promptTokenCount: 2400, candidatesTokenCount: 12, totalTokenCount: 2412 } }) }))
  await page.goto('./planner/#/planner/bulk')
  await page.getByLabel('What should change?').fill('star every task due this week')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await expect(page.getByText('Gemini found nothing to change.')).toBeVisible()

  await page.getByRole('link', { name: 'AI usage' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'AI usage' })).toBeVisible()
  await expect(page.getByText(/^1 request:/)).toHaveText('1 request: 2,400 tokens sent and 12 tokens received, about US$0.0002.')
  const entry = page.locator('ol.ai-log > li')
  await expect(entry.locator('summary')).toContainText('Planner · 2,400 sent, 12 received · US$0.0002 · answered')
  await entry.locator('summary').click()
  await expect(entry.locator('pre').first()).toContainText('Their request: star every task due this week')
  await expect(entry.locator('pre').nth(1)).toHaveText('[]')

  // Kept after a reload, then cleared.
  await page.reload()
  await expect(page.locator('ol.ai-log > li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear the log' }).click()
  await page.getByRole('button', { name: 'Yes, clear the log' }).click()
  await expect(page.getByText('No requests to Gemini yet.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('No requests to Gemini yet.')).toBeVisible()
})
