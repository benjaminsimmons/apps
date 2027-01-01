import { test, expect } from '@playwright/test'

test.use({ actionTimeout: 8000 })

const SHOTS = process.env.SHOTS

for (const width of [390, 1100]) {
  test(`several weeks are planned, shopped for and started, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.clock.setFixedTime(new Date('2027-01-04T10:00:00'))
    const { default: AxeBuilder } = await import('@axe-core/playwright')
    const look = async (name: string) => {
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/weeks-${width}-${name}.png`, fullPage: true })
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    const names = ['Beef stew', 'Chicken curry', 'Pasta bake', 'Tacos']
    for (const [i, name] of names.entries()) {
      await page.goto('./menu/#/menu/meals')
      await page.getByLabel('New meal').fill(name)
      await page.getByRole('button', { name: 'Add meal' }).click()
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      const form = page.locator('form.ingredient-form')
      await form.getByLabel('Ingredient', { exact: true }).fill(i < 2 ? 'Onions' : 'Cheese')
      await form.getByLabel('Amount').fill('200 g')
      await page.getByRole('button', { name: 'Add ingredient' }).click()
    }
    const pick = (name: string) => page.getByLabel(new RegExp('^' + name)).first().check()
    await page.goto('./menu/#/menu/pick')
    for (const name of ['Beef stew', 'Pasta bake', 'Tacos']) await pick(name)
    await page.getByRole('button', { name: /^Next week/ }).click()
    await expect(page.locator('p.picked-count')).toHaveText('0 of 7 picked')
    await expect(page.locator('label', { hasText: 'Tacos' })).toContainText('Also this week')
    await pick('Chicken curry')
    await pick('Tacos')
    await look('pick')

    await page.goto('./menu/#/menu/settings')
    const setting = page.getByRole('region', { name: 'How you plan and shop' })
    for (let i = 0; i < 5; i++) await setting.getByRole('button', { name: 'Fewer: Dinner meals in each plan' }).click()
    await expect(setting.getByRole('alert')).toHaveCount(0)
    await setting.getByLabel('Now, in this week too').check()
    await expect(setting.getByRole('alert')).toContainText('This week: Tacos')
    await look('settings')
    await setting.getByLabel(/^From next week/).check()
    await expect(setting.getByRole('alert')).toHaveCount(0)
    await setting.getByRole('button', { name: 'More: Days to shop for' }).click()
    await setting.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(setting.getByText('Saved.')).toBeVisible()

    await page.goto('./menu/#/menu')
    await page.getByRole('button', { name: /^This week/ }).click()
    await expect(page.getByRole('button', { name: /^This week/ })).toContainText('3 of 7')
    await page.getByRole('button', { name: /^Next week/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Next week' })).toBeVisible()
    await expect(page.getByText('Free night')).toHaveCount(5)
    await page.getByRole('button', { name: 'Move Tacos later' }).click()
    await expect(page.locator('ol.week-plan > li').nth(1)).toContainText('Free night')
    await look('next-week')

    await page.goto('./menu/#/menu/shopping')
    await expect(page.getByText('Everything for 4 to 11 Jan: 4 dinners.')).toBeVisible()
    await expect(page.locator('li', { hasText: 'Onions' })).toContainText('400 g')
    await expect(page.locator('li', { hasText: 'Onions' })).toContainText('Mon 4 and Mon 11 Jan')
    await page.getByText('Everything for 4 to 11 Jan: 4 dinners.').click()
    await look('shopping')
    await page.getByRole('checkbox', { name: 'Have Onions' }).click()
    await page.getByRole('button', { name: 'Fewer: Days to shop for' }).click()
    await page.getByLabel('Add an item').fill('Foil')
    await page.getByRole('button', { name: 'Add to list' }).click()
    await expect(page.getByRole('checkbox', { name: 'Have Foil' })).toBeVisible()

    await page.clock.setFixedTime(new Date('2027-01-11T08:00:00'))
    await page.goto('./menu/#/menu')
    await page.reload()
    await expect(page.getByText('This week ended on Sun 10 Jan.')).toBeVisible()
    await expect(page.getByLabel('Keep the extra items not ticked off: Foil')).toBeChecked()
    await look('ended')
    await page.getByRole('button', { name: 'Start next week', exact: true }).click()
    await expect(page.getByText('11 to 17 Jan is now this week.')).toBeVisible()
    await expect(page.locator('ol.week-plan a')).toHaveText(['Chicken curry', 'Tacos'])
    await look('started')
    await page.goto('./menu/#/menu/shopping')
    await expect(page.getByRole('checkbox', { name: 'Put back Onions' })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: 'Have Foil' })).toBeVisible()
  })
}
