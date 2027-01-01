import { test, expect } from '@playwright/test'

const SHOTS = process.env.SHOTS

test('a snack to freeze: plan a batch, shop for it, make it, eat one and put it back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  page.on('dialog', (d) => { void d.accept() })
  await page.goto('./menu/#/menu/freezer')
  await page.getByLabel('Name', { exact: true }).fill('Banana muffins')
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Banana muffins' })).toBeVisible()
  await page.getByLabel('Ingredient', { exact: true }).fill('Bananas')
  await page.getByLabel('Amount').fill('3')
  await expect(page.getByLabel('Check its best-before date')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add ingredient' }).click()

  await page.goto('./menu/#/menu/shopping')
  await expect(page.getByText('Running low in the freezer: Banana muffins.')).toBeVisible()
  await page.getByRole('link', { name: 'Plan a batch' }).click()
  await page.getByRole('button', { name: 'Plan a batch: Banana muffins' }).click()
  await page.goto('./menu/#/menu/shopping')
  await expect(page.getByText('Banana muffins (to freeze)')).toBeVisible()
  await expect(page.getByText('Running low in the freezer')).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'Have Bananas' }).click()

  await page.goto('./menu/#/menu/freezer')
  await page.getByRole('link', { name: 'Banana muffins' }).click()
  await page.getByRole('button', { name: 'Add to the freezer' }).click()
  await expect(page.getByText('12 portions left.')).toBeVisible()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/freezer-item.png', fullPage: true })
  await page.getByRole('link', { name: 'All freezer snacks' }).click()
  await page.getByRole('button', { name: 'Take one: Banana muffins' }).click()
  await expect(page.getByText(/^11 in the freezer/)).toBeVisible()
  if (SHOTS) await page.screenshot({ path: SHOTS + '/freezer-list.png', fullPage: true })
  await page.getByRole('button', { name: 'Put it back' }).click()
  await expect(page.getByText(/^12 in the freezer/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  await page.reload()
  await page.getByRole('link', { name: 'Banana muffins' }).click()
  await page.getByText('Name, portions and delete').click()
  await page.getByRole('button', { name: 'Delete Banana muffins' }).click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('the freezer pages pass the accessibility checks in light and dark', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  await page.goto('./menu/#/menu/freezer')
  await page.getByLabel('Name', { exact: true }).fill('Apple crumble')
  await page.getByLabel('Snack or dessert').selectOption('Dessert')
  await page.getByRole('button', { name: 'Add it' }).click()
  await page.getByRole('button', { name: 'Add to the freezer' }).click()
  await page.getByText('Name, portions and delete').click()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
  }
  await page.getByRole('link', { name: 'All freezer snacks' }).click()
  await expect(page.getByRole('heading', { name: 'Desserts' })).toBeVisible()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => v.id)).toEqual([])
  }
})
