import { test, expect, type Page } from '@playwright/test'

// "Apps: scroll back to the top when moving between pages".

const scrollY = (page: Page) => page.evaluate(() => window.scrollY)
const scrollDown = async (page: Page, to: number) => {
  await page.evaluate((y) => window.scrollTo(0, y), to)
  await expect.poll(() => scrollY(page)).toBe(to)
}
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

test.use({ viewport: { width: 390, height: 700 } })

test('a page opened from far down another starts at its top, in the same app and in another', async ({ page }) => {
  await page.goto('./planner/#/planner/how-it-works')
  await expect(page.locator('h1')).toBeVisible()
  await scrollDown(page, 900)
  await page.evaluate(() => { window.location.hash = '#/planner/settings' })
  await expect(heading(page, 'Settings')).toBeInViewport()
  expect(await scrollY(page)).toBe(0)
  await scrollDown(page, 900)
  await page.evaluate(() => { window.location.hash = '#/menu/guide' })
  await expect(page.locator('h1')).toBeInViewport()
  expect(await scrollY(page)).toBe(0)
})

test('Back returns to where the person was on the page', async ({ page }) => {
  await page.goto('./menu/#/menu/guide')
  await expect(page.locator('h1')).toBeVisible()
  await scrollDown(page, 900)
  await page.evaluate(() => { window.location.hash = '#/menu/week' })
  await expect.poll(() => scrollY(page)).toBe(0)
  await page.goBack()
  await expect(page).toHaveURL(/#\/menu\/guide$/)
  await expect.poll(() => scrollY(page)).toBe(900)
  await page.goForward()
  await expect(page).toHaveURL(/#\/menu\/week$/)
  await expect(page.locator('h1')).toBeInViewport()
})

test('opening and closing a task keeps the place on the list', async ({ page }) => {
  await page.goto('./planner/#/planner/my-day')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  for (let i = 1; i <= 16; i++) {
    await page.getByLabel('Add a task').fill('Task ' + i)
    await page.getByLabel('Add a task').press('Enter')
    await expect(page.getByRole('button', { name: 'Task ' + i, exact: true })).toBeVisible()
  }
  await scrollDown(page, 300)
  const before = await page.evaluate(() => window.location.hash)
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((b) => b.textContent === 'Task 12')?.click() })
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await scrollY(page)).toBe(300)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => window.location.hash)).toBe(before)
  expect(await scrollY(page)).toBe(300)
})

test('opening a page writes nothing to the browser history, which would cancel a move to another page already on its way', async ({ page }) => {
  await page.addInitScript(() => {
    const counted = window as unknown as { writes: number }
    counted.writes = 0
    for (const name of ['pushState', 'replaceState'] as const) {
      const real = history[name].bind(history)
      history[name] = (...args) => { counted.writes += 1; real(...args) }
    }
  })
  await page.goto('./planner/#/planner/guide')
  for (const hash of ['#/', '#/menu/guide', '#/retirement']) {
    await page.evaluate((h) => { window.location.hash = h }, hash)
    await expect(page.locator('h1').first()).toBeVisible()
  }
  await expect(page).toHaveTitle('Retirement planner')
  expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBe(0)
})
