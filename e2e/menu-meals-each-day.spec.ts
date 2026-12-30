import { test, expect } from '@playwright/test'

test.use({ actionTimeout: 8000 })

const SHOTS = process.env.SHOTS

test('lunches are planned beside dinners: marked, picked for several days, moved and bought', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date('2027-01-04T10:00:00'))
  const shot = async (name: string) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/slots-' + name + '.png', fullPage: true }) }
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const clean = async () => {
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  }
  await page.goto('./#/menu/settings')
  const setting = page.getByRole('region', { name: 'Meals to plan each day' })
  await expect(setting.getByLabel('Dinner')).toBeChecked()
  await expect(setting.getByLabel('Dinner')).toBeDisabled()
  await setting.getByLabel('Lunch').check()
  await expect(setting.getByLabel('Dinner')).toBeEnabled()
  await shot('settings')
  await clean()

  await page.goto('./#/menu/pick?slot=lunch')
  for (const [name, lunch] of [['Vegetable soup', true], ['Tuna wraps', true], ['Roast lamb with rosemary potatoes', false]] as const) {
    await page.goto('./#/menu/meals')
    await page.getByLabel('New meal').fill(name)
    await page.getByRole('button', { name: 'Add meal' }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    if (!lunch) continue
    await page.getByText('Good for: dinner').click()
    await page.getByLabel('Lunch', { exact: true }).check()
    await page.getByLabel('Dinner', { exact: true }).uncheck()
    await expect(page.getByText('Good for: lunch')).toBeVisible()
  }
  await page.goto('./#/menu/meals')
  await page.locator('ul.meal-list a', { hasText: 'Vegetable soup' }).click()
  await page.getByText('Good for: lunch').click()
  await page.locator('form.ingredient-form').getByLabel('Ingredient', { exact: true }).fill('Carrots')
  await page.locator('form.ingredient-form').getByLabel('Amount').fill('500 g')
  await page.getByRole('button', { name: 'Add ingredient' }).click()
  await shot('meal')
  await clean()

  await page.goto('./#/menu/pick')
  const tabs = page.getByRole('navigation', { name: 'Meal of the day' })
  await expect(tabs.getByRole('link')).toHaveText(['Lunch 0 of 7', 'Dinner 0 of 7'])
  await expect(page.locator('ul.pick-list label')).toHaveText(['Tuna wraps', 'Vegetable soup'])
  await page.getByLabel('Vegetable soup', { exact: true }).check()
  await page.getByRole('button', { name: 'One more day: Vegetable soup' }).click()
  await page.getByRole('button', { name: 'One more day: Vegetable soup' }).click()
  await page.getByLabel('Tuna wraps', { exact: true }).check()
  await expect(page.getByText('4 of 7 lunches picked')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Days for Vegetable soup' })).toContainText('3 days')
  await shot('pick')
  await clean()
  await tabs.getByRole('link', { name: /Dinner/ }).click()
  await expect(page.locator('ul.pick-list label')).toHaveText(['Roast lamb with rosemary potatoes'])
  await page.getByLabel('Roast lamb with rosemary potatoes', { exact: true }).check()

  await page.goto('./#/menu')
  const day = (name: string) => page.getByRole('region', { name })
  await expect(day('Mon 4 Jan')).toContainText('Vegetable soup')
  await expect(day('Tue 5 Jan').getByRole('link', { name: 'Pick a dinner' })).toBeVisible()
  await day('Thu 7 Jan').getByRole('button', { name: /^Move Tuna wraps/ }).click()
  await day('Thu 7 Jan').getByRole('button', { name: /^Earlier/ }).click()
  await expect(day('Wed 6 Jan')).toContainText('Tuna wraps')
  await expect(day('Wed 6 Jan').getByRole('button', { name: /^Earlier/ })).toBeFocused()
  await expect(page.getByText('Tuna wraps is now on Wed 6 Jan.')).toBeAttached()
  await shot('week')
  await clean()

  await page.goto('./#/menu/shopping')
  await expect(page.getByText('1500 g')).toBeVisible()
  await expect(page.getByText('Vegetable soup (3 days)')).toBeVisible()
  await shot('shopping')
  await clean()

  await page.goto('./#/menu/settings')
  await setting.getByLabel('Lunch').uncheck()
  await page.goto('./#/menu')
  await expect(page.locator('ol.week-plan > li')).toHaveCount(1)
  await page.goto('./#/menu/settings')
  await setting.getByLabel('Lunch').check()
  await page.reload()
  await page.goto('./#/menu')
  await expect(day('Wed 6 Jan')).toContainText('Tuna wraps')
})
