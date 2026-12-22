import { test, expect, type Page } from '@playwright/test'

// A list's grid: the List or Grid choice, its columns, editing in place, the full-width page, and what waits for Ben.
const open = async (page: Page, view: string) => {
  await page.goto(`./#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible()
}

test('a list shown as a grid stays a grid after a reload, and other lists keep their rows', async ({ page }) => {
  await open(page, 'list/tasks')
  await addTask(page, 'Water the plants')
  await page.getByText('List options').click()
  await page.getByRole('radio', { name: 'Grid' }).check()
  await expect(page.locator('.search-grid').getByRole('button', { name: 'Water the plants' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.search-grid').getByRole('button', { name: 'Water the plants' })).toBeVisible()
  await page.getByLabel('New list').fill('Garden')
  await page.getByRole('button', { name: 'Add list' }).click()
  await page.locator('nav.sidebar').getByRole('link', { name: /^Garden/ }).click()
  await addTask(page, 'Rake leaves')
  await expect(page.locator('.search-grid')).toHaveCount(0)
  await expect(page.locator('ul.tasks').getByRole('button', { name: 'Rake leaves', exact: true })).toBeVisible()
})
