import { test, expect, type Page } from '@playwright/test'

// "Planner: link a task's spec cards and branch"
const open = async (page: Page, view: string) => {
  await page.goto(`./planner/#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}

test('a task shows its spec cards and branch as links into the repository set in App Builder\'s Settings', async ({ page }) => {
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Repository', { exact: true }).fill('https://github.com/octo-org/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Repository' })).toHaveText('Repository saved.')

  await open(page, 'list/tasks')
  await page.getByLabel('Add a task').fill('Paste import steps')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Paste import steps', exact: true }).click()
  await page.getByLabel('Spec cards').fill('planner-paste\nplanner-PasteImport')
  await page.getByLabel('Branch', { exact: true }).fill('planner-paste-steps')
  const links = page.getByRole('list', { name: 'Links to the code' }).getByRole('link')
  await expect(links).toHaveText(['planner-paste.md', 'planner-PasteImport.md', 'planner-paste-steps'])
  await expect(links.first()).toHaveAttribute('href', 'https://github.com/octo-org/planner/blob/planner-paste-steps/spec/cards/planner-paste.md')
  await expect(links.last()).toHaveAttribute('href', 'https://github.com/octo-org/planner/tree/planner-paste-steps')
  await expect(links.first()).toHaveAttribute('target', '_blank')

  // Kept after closing and reopening.
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Paste import steps', exact: true }).click()
  await expect(page.getByLabel('Branch', { exact: true })).toHaveValue('planner-paste-steps')
  await expect(page.getByRole('list', { name: 'Links to the code' }).getByRole('link')).toHaveCount(3)
})

test('with an Azure DevOps repository the spec cards and branch open there', async ({ page }) => {
  // "Branch links for Azure DevOps"
  await open(page, 'settings')
  await page.getByLabel('Show areas, priorities and Focus plans').check()
  await page.goto('./builder/#/builder/settings')
  await page.getByLabel('Repository', { exact: true }).fill('https://contoso@dev.azure.com/contoso/Fabrikam%20Web/_git/planner')
  await page.getByRole('button', { name: 'Save repository' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Repository' })).toHaveText('Repository saved.')
  await page.reload()
  await expect(page.getByLabel('Repository', { exact: true })).toHaveValue('dev.azure.com/contoso/Fabrikam Web/_git/planner')

  await open(page, 'list/tasks')
  await page.getByLabel('Add a task').fill('Azure links')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Azure links', exact: true }).click()
  await page.getByLabel('Spec cards').fill('planner-codeLinks')
  await page.getByLabel('Branch', { exact: true }).fill('azure-links')
  const links = page.getByRole('list', { name: 'Links to the code' }).getByRole('link')
  await expect(links.first()).toHaveAttribute('href', 'https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner?path=%2Fspec%2Fcards%2Fplanner-codeLinks.md&version=GBazure-links')
  await expect(links.last()).toHaveAttribute('href', 'https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner?version=GBazure-links')
})
