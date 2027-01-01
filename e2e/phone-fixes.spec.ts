import { test, expect, type Page } from '@playwright/test'

// Saves pictures of the changed screens when SHOTS names a folder, for a look by eye.
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true })
}
test.use({ viewport: { width: 375, height: 667 } })

test('when the phone refuses to listen, Speak tasks comes back and says where to look', async ({ page }) => {
  await page.addInitScript(() => {
    // Like Safari on an iPhone: a problem, and never an end.
    class Refuses {
      onerror: ((event: { error: string }) => void) | null = null
      start(): void { setTimeout(() => { this.onerror?.({ error: 'service-not-allowed' }) }, 50) }
      stop(): void { /* never ends */ }
    }
    Object.assign(window, { SpeechRecognition: Refuses, webkitSpeechRecognition: Refuses })
  })
  await page.goto('./planner/#/planner/my-day')
  await page.getByRole('button', { name: 'Speak tasks' }).click()
  await expect(page.getByText(/turn on Enable Dictation/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Speak tasks' })).toBeVisible()
  await expect(page.getByText(/^Listening\./)).toHaveCount(0)
  await shot(page, 'speak-refused')
})

test('Takeaways nearby puts Google Maps first and explains a refused Gemini search', async ({ page }) => {
  await page.route('**/generativelanguage.googleapis.com/**', (route) => route.fulfill({ status: 429, json: { error: { message: 'You exceeded your current quota, please check your plan and billing details.' } } }))
  await page.goto('./menu/#/menu/settings')
  await page.getByLabel('Your Gemini key').fill('test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await page.goto('./menu/#/menu/takeaways')
  await page.getByLabel('Where are you?').fill('Newtown')
  await expect(page.getByRole('link', { name: 'Search on Google Maps' })).toBeVisible()
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await expect(page.getByRole('alert')).toContainText('Most free keys do not include live Google search')
  await expect(page.getByRole('alert')).toContainText('You exceeded your current quota')
  await shot(page, 'takeaways')
})

test('a plan is raised by 10% after its preview, undone, and kept as the next version', async ({ page }) => {
  await page.goto('./exercise/#/exercise/templates')
  await page.getByRole('button', { name: 'Use this template' }).first().click()
  await page.getByText('Quick changes', { exact: true }).click()
  await expect(page.getByRole('list', { name: 'What would change' })).toBeVisible()
  await shot(page, 'quick-changes')
  await page.getByRole('button', { name: 'Change this plan', exact: true }).click()
  await expect(page.getByText('Plan changed.')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('The plan is as it was.')).toBeVisible()
  await page.getByLabel('What to change').selectOption({ label: 'Keep it the same, as a new plan for next week' })
  await page.getByRole('button', { name: 'Save as a new plan' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /\(version 2\)$/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
