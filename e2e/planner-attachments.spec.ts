import { test, expect } from '@playwright/test'

test('an Attachments field shows a file box in Task details, and says files need Google Drive or a folder while data is kept in this browser', async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await page.getByLabel('New field').fill('Files')
  await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Attachments' })
  await page.getByRole('button', { name: 'Add field' }).click()
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Fix the gate')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Fix the gate', exact: true }).click()
  const panel = page.getByRole('dialog')
  const box = panel.getByLabel('Files')
  await expect(box).toHaveAttribute('type', 'file')
  await expect(box).toBeDisabled()
  await expect(panel.getByText('To attach files, save your data in Google Drive or a folder you chose (Settings).')).toBeVisible()
})

test('with data in a folder, chosen files go into Planner attachments/<task> [<id>] and are listed in Task details', async ({ page }) => {
  // The browser's own private folder stands in for a folder the person picks.
  await page.addInitScript(() => {
    (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker = () => navigator.storage.getDirectory()
  })
  await page.goto('./planner/#/planner/settings')
  await page.getByRole('button', { name: 'Use a folder' }).click()
  await page.getByLabel('New field').fill('Files')
  await page.getByLabel('Type', { exact: true }).selectOption({ label: 'Attachments' })
  await page.getByRole('button', { name: 'Add field' }).click()
  await page.goto('./planner/#/planner/list/tasks')
  await page.getByLabel('Add a task').fill('Fix the gate')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Fix the gate', exact: true }).click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByText('No files attached yet.')).toBeVisible()
  await panel.getByLabel('Files').setInputFiles([{ name: 'quote.pdf', mimeType: 'application/pdf', buffer: Buffer.from('made-up quote') }])
  await expect(panel.getByRole('link', { name: 'quote.pdf' })).toBeVisible()
  await expect(panel.getByText(/^Kept in .*\/Planner attachments\/Fix the gate \[[^\]]+\]$/)).toBeVisible()
  const names = await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Planner attachments')
    const out: string[] = []
    for await (const [name, handle] of (root as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries()) {
      for await (const [file] of (handle as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries()) out.push(name + '/' + file)
    }
    return out
  })
  expect(names).toHaveLength(1)
  expect(names[0]).toMatch(/^Fix the gate \[[^\]]+\]\/quote\.pdf$/)
  await panel.getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Fix the gate', exact: true }).click()
  await expect(panel.getByRole('link', { name: 'quote.pdf' })).toBeVisible()
})
