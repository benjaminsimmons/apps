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

test('a list with a task layout shows its fields on each row and as grid columns, in the layout order', async ({ page }) => {
  await page.goto('./#/planner/settings')
  await page.getByLabel('New field').fill('Supplier')
  await page.getByRole('button', { name: 'Add field' }).click()
  await page.getByLabel('New layout').fill('Buying')
  await page.getByRole('button', { name: 'Add layout' }).click()
  const form = page.getByRole('group', { name: 'Buying' })
  for (const name of ['List', 'Due date', 'Reminder', 'Repeat', 'Done when', 'Steps']) await form.getByRole('button', { name: 'Remove: ' + name }).click()
  await form.getByRole('button', { name: 'Move up: Supplier' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await open(page, 'list/tasks')
  await addTask(page, 'Buy paint')
  await page.getByText('List options').click()
  await page.getByLabel('Task layout').selectOption({ label: 'Buying' })
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Supplier').fill('Acme')
  await panel.getByLabel('Notes', { exact: true }).fill('Two tins of white')
  await panel.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task .meta').first()).toHaveText('Supplier: Acme · Notes: Two tins of white')
  await page.getByRole('radio', { name: 'Grid' }).check()
  await expect(page.locator('.search-grid th')).toHaveText(['Title', 'Supplier', 'Notes'])
})
