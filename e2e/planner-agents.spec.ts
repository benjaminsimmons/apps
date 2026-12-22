import { test, expect, type Page } from '@playwright/test'
import { readJson, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: an Agents page with who does each role, and a Claude running low switch".
const agents = async (page: Page, file = 'planner.json') => (await readJson(page, file)).settings.agents

test('Ben changes who types the code, switches Claude running low on, and pauses all new work, from the Agents page', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  await page.getByRole('link', { name: 'Agents' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Agents' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Agents' }).getByRole('status')).toHaveText('New work starts as usual.')
  const row = (name: string) => page.getByRole('row', { name: new RegExp('^' + name) })
  await expect(row('Typing the code')).toContainText('Qwen, then Claude')

  // An agent changed: Claude types the code first, and the setting is saved in Ben's own file.
  await page.getByLabel('First choice for Typing the code').selectOption('claude')
  await expect(row('Typing the code')).toContainText('Claude, then Qwen')
  await expect.poll(async () => (await agents(page))?.roles.build).toEqual(['claude', 'qwen'])

  // Claude running low: fixing and card writing go to Gemini first; typing the code stays as set.
  await page.getByLabel(/Claude running low/).check()
  await expect(row('Fixing')).toContainText('Gemini, then Claude')
  await expect(row('Cards and tests')).toContainText('Gemini, then Claude')
  await expect(row('Typing the code')).toContainText('Claude, then Qwen')
  await expect.poll(async () => (await agents(page))?.claudeRunningLow).toBe(true)

  // Pause: no new work starts, until Resume.
  await page.getByRole('button', { name: 'Pause all new work' }).click()
  await expect(page.getByRole('region', { name: 'Agents' }).getByRole('status')).toHaveText('Paused: no new work starts until you press Resume.')
  await expect.poll(async () => (await agents(page))?.paused).toBe(true)

  // An agent's copy never carries the Agents settings, and one written there changes nothing.
  expect(await agents(page, 'planner-claude.json')).toBeUndefined()
  await page.evaluate(async () => {
    const handle = await (await navigator.storage.getDirectory()).getFileHandle('planner-claude.json')
    const data = JSON.parse(await (await handle.getFile()).text())
    data.settings.agents = { roles: {}, claudeRunningLow: false, paused: false, waitingLimit: 5 }
    data.settings.changed = { ...data.settings.changed, agents: '2099-01-01T00:00:00.000Z' }
    const w = await handle.createWritable()
    await w.write(JSON.stringify(data))
    await w.close()
  })
  await page.reload()
  await expect(page.getByRole('region', { name: 'Agents' }).getByRole('status')).toHaveText('Paused: no new work starts until you press Resume.')
  await expect(page.getByLabel(/Claude running low/)).toBeChecked()
  await expect(row('Typing the code')).toContainText('Claude, then Qwen')

  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByRole('region', { name: 'Agents' }).getByRole('status')).toHaveText('New work starts as usual.')
  await expect.poll(async () => (await agents(page))?.paused).toBe(false)
})
