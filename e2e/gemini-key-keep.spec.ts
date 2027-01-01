import { test, expect } from '@playwright/test'

test('before a Gemini key is saved, Settings says where it will be kept; unticked, it is used for this visit only and saved nowhere', async ({ page }) => {
  await page.goto('./exercise/#/exercise/settings')
  const where = page.getByText(/^If you keep it, the key is saved on this device/)
  await expect(where).toBeVisible()
  const keep = page.getByRole('checkbox', { name: 'Keep the key after this visit' })
  await expect(keep).toBeChecked()

  await keep.uncheck()
  await page.getByLabel('Your Gemini key').fill('made-up-visit-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await expect(page.getByRole('status')).toHaveText('Key in use until you close or reload this page, or go to another app. It is not saved.')
  await expect(page.getByText('A key is in use for this visit only.')).toBeVisible()
  expect(await page.evaluate(() => window.localStorage.getItem('apps:gemini-key'))).toBeNull()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Remove key' })).toHaveCount(0)

  // Ticked (the default), the key is kept in this browser as before.
  await page.getByLabel('Your Gemini key').fill('made-up-kept-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await expect(page.getByRole('status')).toHaveText('Key saved.')
  expect(await page.evaluate(() => window.localStorage.getItem('apps:gemini-key'))).toBe('made-up-kept-key')
  await page.reload()
  await expect(page.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeVisible()
})

test("Planner's Settings uses the same key form: it says where the key is kept, and unticked the key is saved nowhere", async ({ page }) => {
  await page.goto('./planner/#/planner/settings')
  await expect(page.getByText(/^If you keep it, the key is saved on this device/)).toBeVisible()
  await page.getByRole('checkbox', { name: 'Keep the key after this visit' }).uncheck()
  await page.getByLabel('Your Gemini key').fill('made-up-visit-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Key in use' })).toHaveText('Key in use until you close or reload this page, or go to another app. It is not saved.')
  await expect(page.getByRole('button', { name: 'Remove key' })).toHaveClass('danger')
  expect(await page.evaluate(() => window.localStorage.getItem('apps:gemini-key'))).toBeNull()
})
