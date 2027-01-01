import { test, expect } from '@playwright/test'

// "Allow Gemini to alter settings": on Change in bulk, Gemini can propose a setting change, which waits in Settings
// under Proposed changes, marked as Gemini's, and changes nothing until Accept. Gemini is mocked; the data is made up.
const at = '2026-01-01T00:00:00.000Z'
const start = {
  version: 1,
  lists: [{ id: 'home', name: 'Home', areaId: null, updatedAt: at }],
  tasks: [],
  areas: [],
  plans: [],
  settings: { extras: false },
}

test('Change in bulk (Gemini mocked) proposes a setting, which changes only when accepted in Settings', async ({ page }) => {
  await page.addInitScript((data) => {
    window.localStorage.setItem('apps:gemini-key', 'made-up-test-key')
    if (window.localStorage.getItem('apps:planner.json') === null) window.localStorage.setItem('apps:planner.json', data)
  }, JSON.stringify(start))
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const text = JSON.stringify([{ kind: 'propose', why: 'You asked to move tasks by button.', change: { kind: 'setting', setting: 'moveButtons', value: true } }])
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await page.goto('./planner/#/planner/bulk')
  await page.getByLabel('What should change?').fill('let me move tasks with buttons')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await page.getByLabel('Propose, to accept in Settings: Turn the Move up and Move down buttons on.').check()
  await page.getByRole('button', { name: 'Make these changes' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Proposed' })).toHaveText('Proposed 1 change, which waits in Settings under Proposed changes until you press Accept.')

  const saved = async () => JSON.parse(await page.evaluate(() => window.localStorage.getItem('apps:planner.json') ?? '{}'))
  await expect.poll(async () => (await saved()).proposals?.length).toBe(1)
  expect((await saved()).settings.moveButtons).toBeUndefined()

  const settingsLink = page.getByRole('navigation', { name: 'Planner' }).locator('a[href="#/planner/settings/proposals"]')
  await expect(settingsLink).toHaveText('Settings1 proposed change')
  await settingsLink.click()
  await expect(page.locator('#proposals-title')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'Proposed changes' })).toBeVisible()
  await expect(page.getByText("Proposed by Gemini. Gemini's reason: You asked to move tasks by button.")).toBeVisible()
  const moveButtons = page.getByLabel('Show move up and down buttons')
  await expect(moveButtons).not.toBeChecked()
  await page.getByRole('button', { name: 'Accept: Turn the Move up and Move down buttons on.' }).click()
  await expect(moveButtons).toBeChecked()
  await expect.poll(async () => (await saved()).settings.moveButtons).toBe(true)
})
