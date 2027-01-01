import { test, expect } from '@playwright/test'

// "Planner: task names and tick circles are easier to read and press on a phone". All tasks are made up.
test('on a phone, a task row gives its name the room, wraps a long link, and ticks from just outside the circle', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  const link = 'https://example.com/a-very-long-address/with-many-parts/that-never-has-a-space/in-it-at-all'
  for (const title of ['Ask the council about the footpath outside the library', link]) {
    await page.getByLabel('Add a task').fill(title)
    await page.getByLabel('Add a task').press('Enter')
  }
  const row = page.locator('.task').filter({ hasText: 'Ask the council' })
  const star = (await row.locator('.star').boundingBox())!
  const whole = (await row.boundingBox())!
  expect(whole.x + whole.width - (star.x + star.width), 'nothing empty right of the star').toBeLessThan(20)
  expect(star.x - (await row.locator('.title').boundingBox())!.x, 'room for the name; it was 169').toBeGreaterThan(210)
  const linkRow = page.locator('.task').filter({ hasText: 'example.com' })
  const name = (await linkRow.locator('.title').boundingBox())!
  expect(name.x + name.width).toBeLessThanOrEqual((await linkRow.locator('.star').boundingBox())!.x)
  expect(await linkRow.locator('.title').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  await page.screenshot({ path: 'test-results/planner-task-rows.png' })
  const circle = (await row.locator('input').boundingBox())!
  expect(Math.round(circle.width)).toBe(24)
  await page.mouse.click(circle.x + circle.width / 2, circle.y - 7)
  await expect(row.locator('input')).toBeChecked()
})
