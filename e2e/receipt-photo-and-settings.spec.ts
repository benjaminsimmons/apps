import { test, expect, type Page } from '@playwright/test'

// Saves pictures of the changed screens when SHOTS names a folder, for a look by eye.
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true })
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
test.use({ viewport: { width: 375, height: 667 } })

test('a photo of a receipt is sent only when asked, as a picture, and its lines are checked before saving', async ({ page }) => {
  const sent: string[] = []
  await page.route('**/generativelanguage.googleapis.com/**', (route) => {
    sent.push(route.request().postData() ?? '')
    return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: '{"shop": "ALDI", "items": ["Bread", "Dish soap"]}' }] } }] } })
  })
  await page.goto('./menu/#/menu/settings')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await page.goto('./menu/#/menu/receipt')
  // A real picture, too big to send as it is, so the browser has to shrink it.
  const picture = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2400
    canvas.height = 3200
    const c = canvas.getContext('2d')
    if (c === null) return ''
    const noise = c.createImageData(2400, 3200)
    for (let i = 0; i < noise.data.length; i++) noise.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251
    c.putImageData(noise, 0, 0)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await page.getByLabel('Photo of the receipt').setInputFiles({ name: 'receipt.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') })
  await expect(page.getByRole('img', { name: 'The receipt you chose' })).toBeVisible()
  expect(sent).toEqual([])
  await shot(page, 'receipt-photo')
  expect(await fits(page)).toBe(true)
  await page.getByRole('button', { name: 'Read the photo with Gemini' }).click()
  await expect(page.getByLabel('Line 2', { exact: true })).toHaveValue('Dish soap')
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatch(/"mimeType":"image\/(png|jpeg)"/)
  await page.getByRole('button', { name: 'Save these' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'New extra items: 2' })).toBeVisible()
})

test('Settings marks the storage in use, and links to the page where a key is made', async ({ page }) => {
  for (const app of ['planner', 'menu', 'trip', 'exercise', 'retirement', 'builder']) {
    await page.goto(`./#/${app}/settings`)
    await expect(page.locator('.store-choice.chosen h3')).toHaveText('This browserIn use now')
    await expect(page.getByRole('button', { name: 'Keep in this browser' })).toHaveCount(0)
    expect(await fits(page), app).toBe(true)
    if (app !== 'retirement') await expect(page.getByRole('link', { name: 'Google AI Studio' })).toHaveAttribute('href', 'https://aistudio.google.com/apikey')
    if (app === 'menu') await shot(page, 'settings-choices')
  }
})
