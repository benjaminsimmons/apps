import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

// "Export a list to json to email its details": List options downloads the list and its tasks as a JSON file.
test('Export this list downloads the list and its tasks, with notes and steps, as a Planner backup file', async ({ page }) => {
  await page.goto('./planner/#/planner/list/tasks')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Buy paint')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Buy paint', exact: true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Notes', { exact: true }).fill('White gloss')
  await panel.getByLabel('Add a step').fill('Measure the door')
  await panel.getByLabel('Add a step').press('Enter')
  await panel.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByText('List options').click()
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export this list' }).click()])
  const day = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
  expect(file.suggestedFilename()).toBe(`planner-list-tasks-${day}.json`)
  const saved = JSON.parse(readFileSync(await file.path(), 'utf8')) as { version: number; lists: { name: string }[]; tasks: { title: string; notes: string; steps: { title: string }[] }[] }
  expect([saved.version, saved.lists.map((l) => l.name)]).toEqual([1, ['Tasks']])
  expect(saved.tasks.find((t) => t.title === 'Buy paint')).toMatchObject({ notes: 'White gloss', steps: [{ title: 'Measure the door' }] })
})
