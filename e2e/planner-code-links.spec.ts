import { test, expect, type Page } from '@playwright/test'

// "Planner: link a task's spec cards and branch"
const open = async (page: Page, view: string) => {
  await page.goto(`./#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}

test('a task shows its spec cards and branch as links into the repository set in Settings', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.getByLabel('GitHub repository').fill('https://github.com/octo-org/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Repository' })).toHaveText('Repository saved.')

  await open(page, 'list/tasks')
  await page.getByLabel('Add a task').fill('Paste import steps')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Paste import steps', exact: true }).click()
  await page.getByLabel('Spec cards').fill('planner-paste\nplanner-PasteImport')
  await page.getByLabel('Branch', { exact: true }).fill('planner-paste-steps')
  const links = page.getByRole('list', { name: 'Links on GitHub' }).getByRole('link')
  await expect(links).toHaveText(['planner-paste.md', 'planner-PasteImport.md', 'planner-paste-steps'])
  await expect(links.first()).toHaveAttribute('href', 'https://github.com/octo-org/planner/blob/planner-paste-steps/spec/cards/planner-paste.md')
  await expect(links.last()).toHaveAttribute('href', 'https://github.com/octo-org/planner/tree/planner-paste-steps')
  await expect(links.first()).toHaveAttribute('target', '_blank')

  // Kept after closing and reopening.
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Paste import steps', exact: true }).click()
  await expect(page.getByLabel('Branch', { exact: true })).toHaveValue('planner-paste-steps')
  await expect(page.getByRole('list', { name: 'Links on GitHub' }).getByRole('link')).toHaveCount(3)
})
