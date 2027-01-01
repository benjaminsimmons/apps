import { test, expect } from '@playwright/test'

test('a layout put in order, with a custom field, shows in that order in task details after a reload', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('New field').fill('Supplier')
  await page.getByRole('button', { name: 'Add field' }).click()
  await page.getByLabel('New layout').fill('Buying')
  await page.getByRole('button', { name: 'Add layout' }).click()
  const form = page.getByRole('group', { name: 'Buying' })
  for (const name of ['Reminder', 'Repeat', 'Done when', 'Waiting for you']) await form.getByRole('button', { name: 'Remove: ' + name }).click()
  const order = () => form.getByRole('listitem').evaluateAll((rows) => rows.map((r) => r.querySelector('span')?.textContent))
  await expect.poll(order).toEqual(['List', 'Due date', 'Notes', 'Steps', 'Supplier'])

  // Drag Supplier to the top, then move Due date down with its button.
  await form.getByRole('listitem').filter({ hasText: 'Supplier' }).dragTo(form.getByRole('listitem').filter({ hasText: 'List' }))
  await expect.poll(order).toEqual(['Supplier', 'List', 'Due date', 'Notes', 'Steps'])
  await form.getByRole('button', { name: 'Move down: Due date' }).click()
  await form.getByRole('button', { name: 'Move up: Steps' }).click()
  const wanted = ['Supplier', 'List', 'Notes', 'Steps', 'Due date']
  await expect.poll(order).toEqual(wanted)
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  await page.reload()
  await expect.poll(order).toEqual(wanted)
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Buy paint')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Layout').selectOption({ label: 'Buying' })
  const tops = async () => Promise.all([
    panel.getByLabel('Title'), panel.getByLabel('Supplier'), panel.getByLabel('List', { exact: true }), panel.getByLabel('Notes', { exact: true }),
    panel.getByLabel('Add a step'), panel.getByLabel('Due date', { exact: true }),
  ].map(async (box) => (await box.boundingBox())?.y ?? -1))
  const at = await tops()
  expect(at).toEqual([...at].sort((a, b) => a - b))
  expect(new Set(at).size).toBe(6)
  await expect(panel.getByLabel('Reminder')).toBeHidden()
})

test("a task's own layout is kept after a reload, on its details and its row, until it goes back to the list's layout", async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('New layout').fill('Notes only')
  await page.getByRole('button', { name: 'Add layout' }).click()
  const form = page.getByRole('group', { name: 'Notes only' })
  for (const name of ['List', 'Due date', 'Reminder', 'Repeat', 'Done when', 'Waiting for you', 'Steps']) await form.getByRole('button', { name: 'Remove: ' + name }).click()
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Buy paint')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Layout').selectOption({ label: 'Notes only' })
  await panel.getByLabel('Notes', { exact: true }).fill('White gloss')
  await panel.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task').filter({ hasText: 'Buy paint' }).locator('.meta')).toHaveText('Notes: White gloss')
  await page.reload()
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  await expect(panel.getByLabel('Layout')).toHaveValue(/.+/)
  await expect(panel.getByLabel('Due date', { exact: true })).toBeHidden()
  await panel.getByLabel('Layout').selectOption({ label: "The list's layout" })
  await expect(panel.getByLabel('Due date', { exact: true })).toBeVisible()
  await panel.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.task').filter({ hasText: 'Buy paint' })).not.toContainText('Notes: White gloss')
})
