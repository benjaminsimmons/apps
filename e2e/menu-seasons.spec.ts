import { test, expect } from '@playwright/test'

const SHOTS = process.env.SHOTS

test('a meal gets its seasons and a summer version, and picking puts what suits the season first', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00'))
  await page.goto('./menu/#/menu/meals')
  for (const name of ['Beef stew', 'Zucchini slice']) {
    await page.goto('./menu/#/menu/meals')
    await page.getByLabel('New meal').fill(name)
    await page.getByRole('button', { name: 'Add meal' }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  await page.goto('./menu/#/menu/meals')
  await page.locator('ul.meal-list a', { hasText: 'Beef stew' }).click()
  await page.getByText('Seasons: all year').click()
  await page.getByLabel('Winter', { exact: true }).check()
  await expect(page.getByText('Seasons: winter')).toBeVisible()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/season-meal.png', fullPage: true })
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const clean = async () => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
  await clean()

  await page.goto('./menu/#/menu/pick')
  await expect(page.locator('ul.pick-list label')).toHaveText(['Zucchini slice', /Beef stew.*Winter/])
  await expect(page.getByText('Meals for summer come first')).toBeVisible()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/season-pick.png', fullPage: true })
  await clean()

  await page.goto('./menu/#/menu/meals')
  await page.getByLabel('Only meals for summer').check()
  await expect(page.locator('ul.meal-list a')).toHaveCount(1)
  await page.getByLabel('Only meals for summer').uncheck()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/season-meals.png', fullPage: true })
  await clean()
  await page.locator('ul.meal-list a', { hasText: 'Beef stew' }).click()
  await page.getByText('Seasons: winter').click()
  await page.getByLabel('Season for the new version').selectOption('Summer')
  await page.getByRole('button', { name: 'Make this version' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Beef stew (summer)' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Seasons: summer')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
