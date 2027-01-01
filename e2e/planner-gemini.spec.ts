import { test, expect, type Page, type Route } from '@playwright/test'

/** Planner with a made-up Gemini key saved in this browser; every Gemini call is answered by `answer`. */
async function plannerWithGemini(page: Page, answer: (route: Route) => Promise<void>) {
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', answer)
}

test("when Google refuses a request, its own reason shows on its own line under Planner's message", async ({ page }) => {
  await plannerWithGemini(page, (route) => route.fulfill({ status: 403, contentType: 'application/json',
    body: JSON.stringify({ error: { code: 403, message: 'User location is not supported for the API use.', status: 'FAILED_PRECONDITION' } }) }))
  await page.goto('./planner/#/planner/bulk')
  await page.getByLabel('What should change?').fill('star every task')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  const alert = page.getByRole('alert').filter({ hasText: 'Google said' })
  await expect(alert).toHaveText('Gemini did not accept your key. Check it in Settings.\nGoogle said: User location is not supported for the API use.')
  // The reason starts a line of its own: "Google said" begins at the left edge, below the first sentence.
  const place = await alert.evaluate((el) => {
    const text = el.firstChild as Text
    const range = document.createRange()
    range.setStart(text, text.data.indexOf('Google said'))
    range.setEnd(text, text.data.indexOf('Google said') + 1)
    const said = range.getBoundingClientRect()
    range.setStart(text, 0)
    range.setEnd(text, 1)
    const first = range.getBoundingClientRect()
    return { left: Math.round(said.left - first.left), below: said.top > first.top }
  })
  expect(place).toEqual({ left: 0, below: true })
})
