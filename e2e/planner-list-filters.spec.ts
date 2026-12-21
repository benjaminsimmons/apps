import { test, expect } from '@playwright/test'

test('a list filtered to tasks with no Focus plan updates as a task is given one, and keeps its filter after a reload', async ({ page }) => {
  await page.goto('./#/planner/settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.getByRole('link', { name: 'Focus plans' }).click()
  await page.getByLabel('Name').fill('Sprint')
  await page.getByLabel('Goal').fill('Ship it')
  await page.getByRole('button', { name: 'Start plan' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Sprint' })).toBeVisible()
  await page.goto('./#/planner/list/tasks')
  for (const title of ['Plan the trip', 'Pay the bill']) {
    await page.getByLabel('Add a task').fill(title)
    await page.getByLabel('Add a task').press('Enter')
  }
  await page.getByLabel('Filter: Focus plan').selectOption({ label: 'No Focus plan' })
  const shown = page.getByRole('main').getByRole('button', { name: /^(Plan the trip|Pay the bill)$/ })
  await expect(shown).toHaveCount(2)
  await page.getByRole('button', { name: 'Pay the bill', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Focus plan', { exact: true }).selectOption({ label: 'Sprint' })
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(shown).toHaveCount(1)
  await expect(page.getByText('Showing 1 of 2 tasks.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Filter: Focus plan')).toHaveValue('none')
  await expect(shown).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(shown).toHaveCount(2)
})
