import { test, expect, type Page } from '@playwright/test'

// "Sprint planning mode for iphone": plan a sprint on a phone-sized screen with taps only, each saved at once.
test.use({ viewport: { width: 375, height: 812 } })

const open = async (page: Page, view: string) => {
  // The planning extras are switched on in Planner's Settings; everything else is in App Builder.
  await page.goto(`./#/${view === 'settings' ? 'planner' : 'builder'}/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}

test('on a phone, the tasks of a saved search are tapped into In plan or Not in plan, can move back, and stay after a reload', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await open(page, 'focus')
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Start plan' }) })
  await form.getByLabel('Name').fill('Holiday sprint')
  await form.getByLabel('Start', { exact: true }).fill('2020-01-01')
  await form.getByLabel('End', { exact: true }).fill('2099-12-31')
  await form.getByRole('button', { name: 'Start plan' }).click()
  await open(page, 'list/tasks')
  for (const title of ['Book the ferry', 'Do my tax return', 'Pack the car']) {
    await page.getByLabel('Add a task').fill(title)
    await page.getByLabel('Add a task').press('Enter')
  }
  await open(page, 'advanced-search')
  await page.getByLabel('Name').fill('Everything open')
  await page.getByRole('button', { name: 'Save search' }).click()
  await expect(page.getByText('Search saved.')).toBeVisible()

  await open(page, 'focus')
  await page.getByRole('link', { name: 'Plan a sprint: Holiday sprint' }).click()
  await expect(page.getByRole('heading', { name: 'Plan a sprint' })).toBeVisible()
  await page.getByLabel('Choose from').selectOption({ label: 'Everything open' })
  await expect(page.getByRole('button', { name: 'Not decided 3', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'In plan: Book the ferry', exact: true }).click()
  await page.getByRole('button', { name: 'Not in plan: Do my tax return', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Not decided 1', exact: true })).toBeVisible()
  await expect(page.getByText('In plan: 1 task')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByRole('button', { name: 'Not in plan 1', exact: true }).click()
  await page.getByRole('button', { name: 'In plan: Do my tax return', exact: true }).click()
  await page.getByRole('button', { name: 'In plan 2', exact: true }).click()
  await expect(page.getByRole('list', { name: 'In plan' }).getByRole('button', { name: 'Do my tax return', exact: true })).toBeVisible()
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(375)

  // "Planner: give the Plan a sprint page a proper layout on the phone": as its wireframes.
  const filters = page.getByRole('group', { name: 'Filter' }).getByRole('button')
  const tops = await filters.evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)   // one row
  expect(await page.getByRole('list', { name: 'In plan' }).evaluate((ul) => getComputedStyle(ul).listStyleType)).toBe('none')
  await expect(page.locator('.sprint-pick-source > summary')).toHaveText('Holiday sprint · from "Everything open"')
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    const { violations } = await new AxeBuilder({ page }).include('.sprint-pick').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${scheme}: ${v.id} (${v.nodes.length})`)).toEqual([])
    await page.screenshot({ path: `test-results/sprint-pick-${scheme}.png`, fullPage: true })
  }
})

// "Planner: the sprint menu's Plan a sprint link opens the plan you were last on".
test('after planning one sprint and leaving, the sprint menu\'s Plan a sprint link opens that sprint again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await open(page, 'focus')
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Start plan' }) })
  for (const [name, start] of [['Early sprint', '2020-01-01'], ['Late sprint', '2021-01-01']]) {
    await form.getByLabel('Name').fill(name)
    await form.getByLabel('Start', { exact: true }).fill(start)
    await form.getByLabel('End', { exact: true }).fill('2099-12-31')
    await form.getByRole('button', { name: 'Start plan' }).click()
    await expect(page.getByRole('button', { name: 'Finish ' + name })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Plan a sprint: Late sprint' }).click()
  await expect(page.getByLabel('Plan', { exact: true })).toHaveValue(/.+/)
  const late = await page.getByLabel('Plan', { exact: true }).inputValue()
  await open(page, 'list/tasks')
  await page.getByRole('button', { name: 'Sprint planning' }).click()
  await page.getByRole('navigation', { name: 'App Builder' }).getByRole('link', { name: 'Plan a sprint', exact: true }).click()
  await expect(page.getByLabel('Plan', { exact: true })).toHaveValue(late)
  await expect(page.getByLabel('Plan', { exact: true }).locator('option:checked')).toHaveText('Late sprint')
})
