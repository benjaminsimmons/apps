import { test, expect, type Page } from '@playwright/test'

// Areas can be renamed and put in order in Settings, and a list moved to an area from its List options.
const openPlanner = async (page: Page, view = 'my-day') => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addArea = async (page: Page, name: string) => {
  await page.getByLabel('New area').fill(name)
  await page.getByRole('button', { name: 'Add area' }).click()
  await expect(page.getByLabel('Area name: ' + name)).toBeVisible()
}

test('an area can be renamed and dragged above another, and a list moved to it from List options', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openPlanner(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.getByLabel('New list').fill('Garden')
  await page.getByRole('button', { name: 'Add list' }).click()
  await addArea(page, 'Work')
  await addArea(page, 'Hom')
  await page.getByLabel('Area name: Hom').fill('Home')
  await page.getByRole('button', { name: 'Rename area: Hom' }).click()
  await expect(page.locator('section[aria-labelledby="areas-title"]').getByRole('status')).toHaveText('Area renamed.')
  const rows = page.locator('ul.areas > li')
  await rows.nth(1).dragTo(rows.nth(0))
  await expect(page.locator('ul.areas > li input[type="text"]').first()).toHaveValue('Home')
  await page.getByRole('link', { name: /^Garden/ }).click()
  await page.locator('details.list-tools summary').click()
  await page.getByLabel('Move to area').selectOption({ label: 'Home' })
  await expect(page.locator('details.list-tools').getByRole('status')).toHaveText('Moved to Home.')
  await openPlanner(page, 'list/tasks')
  await page.locator('details.list-tools summary').click()
  await page.getByLabel('Move to area').selectOption({ label: 'Work' })
  const groups = page.locator('nav.sidebar section.area-group h3')
  await expect(groups).toHaveText(['Home', 'Work'])
  await expect(page.locator('nav.sidebar section.area-group').first().getByRole('link', { name: /^Garden/ })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await expect(page.locator('nav.sidebar section.area-group h3')).toHaveText(['Home', 'Work'])
})
