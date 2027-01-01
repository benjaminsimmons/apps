import { test, expect } from '@playwright/test'
import { addAgentTask, readFile, readJson, useFolder } from './planner-agent-helpers.ts'

// "Planner: keep finished work orders' documents outside the main Planner file".
test('a finished task\'s documents move to a file of their own, open from the task, and are in the backup', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-08T10:00:00.000Z') })
  await useFolder(page)
  const at = '2027-03-05T10:00:00.000Z'
  const work = {
    roles: { build: 'qwen' }, checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 3 },
    steps: [{ role: 'build', agent: 'qwen', attempts: 1, minutes: 3, result: 'passed', at }],
    documents: [{ type: 'cards', round: 1, body: '# Brief\nBuild the shelf page.', submittedAt: at, by: 'claude' }],
  }
  const listId = await addAgentTask(page, 'planner-claude.json', { id: 'f', title: 'Add the shelf page', done: true, completedAt: at, work })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect.poll(() => readFile(page, 'planner.json')).toContain('Build the shelf page.')
  await page.clock.runFor(61_000)
  await expect.poll(() => readFile(page, 'planner-finished-work-f.json')).toContain('Build the shelf page.')
  await page.clock.runFor(61_000)
  await expect.poll(async () => (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === 'f').work.documents[0].body).toBe('')
  // Claude's copy still holds the text from before: merging it again does not bring it back.
  expect(await readFile(page, 'planner-claude.json')).toContain('Build the shelf page.')
  await page.reload()
  await page.clock.runFor(61_000)
  expect(await readFile(page, 'planner.json')).not.toContain('Build the shelf page.')

  await page.goto('./builder/#/builder/list/' + listId + '?task=f')
  if (process.env.SHOTS !== undefined) await page.screenshot({ path: process.env.SHOTS + '/finished-work.png', fullPage: true })
  await page.goto('./builder/#/builder/review/f?doc=cards')
  await expect(page.getByText('Build the shelf page.').first()).toBeVisible()
  if (process.env.SHOTS !== undefined) await page.screenshot({ path: process.env.SHOTS + '/finished-review.png', fullPage: true })

  await page.goto('./planner/#/planner/transfer')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup' }).click()
  const { readFile: read } = await import('node:fs/promises')
  expect(await read((await (await download).path()), 'utf8')).toContain('Build the shelf page.')

  // Export this list has the text too.
  await page.goto('./planner/#/planner/list/' + listId)
  await page.getByText('List options').click()
  const exported = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export this list' }).click()
  expect(await read((await (await exported).path()), 'utf8')).toContain('Build the shelf page.')
})
