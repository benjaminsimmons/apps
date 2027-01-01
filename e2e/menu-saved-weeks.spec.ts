import { test, expect } from '@playwright/test'

test.use({ actionTimeout: 8000 })

const SHOTS = process.env.SHOTS

test('a week is saved under a name, and the next week is filled with it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'))
  for (const name of ['Beef stew', 'Zucchini slice', 'Tacos']) {
    await page.goto('./menu/#/menu/meals')
    await page.getByLabel('New meal').fill(name)
    await page.getByRole('button', { name: 'Add meal' }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  await page.goto('./menu/#/menu/pick')
  await page.getByLabel('Tacos', { exact: true }).check()
  await page.getByLabel('Beef stew', { exact: true }).check()
  await page.getByText('Saved weeks', { exact: true }).click()
  await page.getByLabel("Save this week's meals as").fill('Easy week')
  await page.getByRole('button', { name: 'Save week' }).click()
  await expect(page.getByText('Saved "Easy week".')).toBeVisible()
  await page.getByRole('button', { name: 'Change Easy week' }).click()
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const clean = async () => {
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
  await clean()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/saved-week-change.png', fullPage: true })

  await page.getByRole('button', { name: /^Next week/ }).click()
  await expect(page.locator('p.picked-count')).toHaveText('0 of 7 picked')
  await page.getByRole('button', { name: 'Use Easy week for next week' }).click()
  await expect(page.getByText('Week starting Sun 17 Jan.')).toBeVisible()
  await expect(page.locator('p.picked-count')).toHaveText('2 of 7 picked')
  await page.goto('./menu/#/menu')
  await expect(page.getByRole('heading', { level: 1, name: 'Next week' })).toBeVisible()
  await expect(page.locator('ol.week-plan .meal-name')).toHaveText(['Tacos', 'Beef stew'])

  await page.reload()
  await page.goto('./menu/#/menu/pick')
  await page.getByText('Saved weeks (1)').click()
  await expect(page.getByText('2 dinners')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Next week/ })).toContainText('2 of 7')
})
