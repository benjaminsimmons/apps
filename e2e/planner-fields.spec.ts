import { test, expect, type Page } from '@playwright/test'

const addField = async (page: Page, name: string, type: string, options?: string) => {
  await page.getByLabel('New field').fill(name)
  await page.getByLabel('Type', { exact: true }).selectOption({ label: type })
  if (options !== undefined) await page.getByLabel('Options, one on each line', { exact: true }).fill(options)
  await page.getByRole('button', { name: 'Add field' }).click()
  await expect(page.getByLabel('Field name: ' + name, { exact: true })).toBeVisible()
}

test('a custom field of each type is made, filled in and still there after a reload', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await addField(page, 'Supplier', 'Text')
  await addField(page, 'Cost', 'Number')
  await addField(page, 'Paid on', 'Date')
  await addField(page, 'Shop', 'Drop-down', 'Acme\nBunnings')
  await addField(page, 'Approved', 'Check box')

  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Buy paint')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Supplier').fill('Paint Place')
  await panel.getByLabel('Cost').fill('1,250.75')
  await panel.getByLabel('Paid on', { exact: true }).fill('2027-03-04')
  await panel.getByLabel('Shop').selectOption('Bunnings')
  await panel.getByLabel('Approved').check()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toBeHidden()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  await expect(panel.getByLabel('Supplier')).toHaveValue('Paint Place')
  await expect(panel.getByLabel('Cost')).toHaveValue('1250.75')
  await expect(panel.getByLabel('Paid on', { exact: true })).toHaveValue('2027-03-04')
  await expect(panel.getByLabel('Shop')).toHaveValue('Bunnings')
  await expect(panel.getByLabel('Approved')).toBeChecked()

  // A layout shows a custom field only when it is on the form there.
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('New layout').fill('Buying')
  await page.getByRole('button', { name: 'Add layout' }).click()
  await page.getByRole('group', { name: 'Buying' }).getByRole('button', { name: 'Remove: Supplier' }).click()
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  await panel.getByLabel('Layout').selectOption({ label: 'Buying' })
  await expect(panel.getByLabel('Supplier')).toBeHidden()
  await expect(panel.getByLabel('Cost')).toBeVisible()
})
