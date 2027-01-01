import { test, expect } from '@playwright/test'
import { readJson, turnOnCoding, useFolder } from './planner-agent-helpers.ts'

// "Planner: allow Claude a share of its weekly limit each day".
test('Ben lets Claude use up to 80% of its weekly limit today, then goes back to the default, from the Agents page', async ({ page }) => {
  await useFolder(page)
  await turnOnCoding(page)
  await page.goto('./builder/#/builder/agents')
  const label = 'Claude may use up to this much of its weekly limit today (%)'
  await expect(page.getByText(/^Left blank, Claude may use \d+% of its weekly limit by tonight: 14% for each day of its week/)).toBeVisible()

  await page.getByLabel(label).fill('80')
  await page.getByRole('button', { name: 'Save: ' + label }).click()
  await expect(page.getByText('Today Claude may use up to 80% of its weekly limit, as you set it, until midnight; then the default applies again.')).toBeVisible()
  const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
  await expect.poll(async () => (await readJson(page, 'planner.json')).settings.agents?.claudeDayAllowance).toEqual({ date: today, percent: 80 })

  await page.reload()
  await expect(page.getByLabel(label)).toHaveValue('80')
  await page.getByLabel(label).fill('')
  await page.getByRole('button', { name: 'Save: ' + label }).click()
  await expect(page.getByText(/^Left blank, Claude may use/)).toBeVisible()
  await expect.poll(async () => (await readJson(page, 'planner.json')).settings.agents?.claudeDayAllowance).toBeUndefined()
})
