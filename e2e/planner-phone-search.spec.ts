import { test, expect } from '@playwright/test'

// "Planner: keep the Planner title visible on mobile without cutting off the search placeholder". All tasks are made up.
test('on a phone, the app name shows, and search opens a box wide enough to read', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Compare insurance quotes')
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.locator('.topbar .brand')).toBeVisible()
  await expect(page.getByLabel('Search tasks')).toBeHidden()
  await page.screenshot({ path: 'test-results/planner-phone-bar.png' })
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const box = page.getByLabel('Search tasks')
  await expect(box).toBeFocused()
  await page.keyboard.type('insurance quotes')
  expect((await box.boundingBox())!.width).toBeGreaterThan(190)
  await page.screenshot({ path: 'test-results/planner-phone-search.png' })
  const advanced = (await page.getByRole('button', { name: 'Advanced search', exact: true }).boundingBox())!
  const cross = (await page.getByRole('button', { name: 'Close search' }).locator('svg').boundingBox())!
  expect(cross.x, 'the cross sits after Advanced, not over the magnifier').toBeGreaterThan(advanced.x + advanced.width)
  await page.keyboard.press('Enter')
  await expect(box).toBeHidden()
  await expect(page.getByRole('button', { name: 'Compare insurance quotes', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1200, height: 800 })
  await expect(box).toBeVisible()
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeHidden()
})
