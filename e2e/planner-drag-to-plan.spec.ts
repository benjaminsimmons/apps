import { test, expect, type Page } from '@playwright/test'

// "Planner: drag tasks into a Focus plan"
const open = async (page: Page, view: string) => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}

test('a task dragged from a list onto the Focus plan at the top of the menu joins that plan', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await open(page, 'focus')
  await page.getByLabel('Name').fill('Spring clean')
  await page.getByLabel('Start', { exact: true }).fill('2020-01-01')
  await page.getByLabel('End', { exact: true }).fill('2099-12-31')
  await page.getByRole('button', { name: 'Start plan' }).click()

  await open(page, 'list/tasks')
  await page.getByLabel('Add a task').fill('Wash the windows')
  await page.getByLabel('Add a task').press('Enter')
  const row = page.locator('.task', { hasText: 'Wash the windows' })
  await expect(row).toBeVisible()
  await expect(row.locator('.plan-name')).toHaveCount(0)

  await row.dragTo(page.locator('.running-plan'))
  await expect(row.locator('.plan-name')).toHaveText('Spring clean')
  await expect(page.locator('.running-plan .plan-facts')).toContainText('0 of 1 tasks done')

  // The way without dragging still works: Task details shows the plan, and can take it off.
  await page.getByRole('button', { name: 'Wash the windows', exact: true }).click()
  await expect(page.getByLabel('Focus plan', { exact: true }).locator('option:checked')).toHaveText('Spring clean')
})
