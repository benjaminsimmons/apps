import { test, expect } from '@playwright/test'

test('Gemini (mocked) writes notes and steps from a task name; they show first and are added only when accepted', async ({ page }) => {
  const asked: string[] = []
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = '```json\n' + JSON.stringify({ notes: 'Book a van early.\nCheck the new address.', steps: ['Get boxes', 'Pack the kitchen'] }) + '\n```'
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await page.goto('./planner/#/planner/my-day')
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await page.getByLabel('Add a task').fill('Move house')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Move house', exact: true }).click()

  await page.getByRole('button', { name: 'Write notes and steps with Gemini' }).click()
  const offer = page.getByRole('region', { name: 'Notes and steps from Gemini' })
  await expect(offer.getByRole('listitem')).toHaveText(['Get boxes', 'Pack the kitchen'])
  await expect(offer).toContainText('Check the new address.')
  expect(asked).toHaveLength(1)
  expect(asked[0]).toContain('Task: Move house')
  // Shown, not yet added.
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('')
  await expect(page.getByRole('checkbox', { name: 'Get boxes', exact: true })).toHaveCount(0)

  await offer.getByRole('button', { name: 'Add these notes and steps' }).click()
  await expect(offer).toHaveCount(0)
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('Book a van early.\nCheck the new address.')
  await expect(page.getByRole('checkbox', { name: 'Get boxes', exact: true })).toBeVisible()
  // Saved: closed, reloaded and opened again, the task still has them.
  await page.locator('aside.detail').getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Move house', exact: true }).click()
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('Book a van early.\nCheck the new address.')
  await expect(page.getByRole('checkbox', { name: 'Pack the kitchen', exact: true })).toBeVisible()
})

test('a suggestion that is discarded changes nothing', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ notes: 'Some notes', steps: ['A step'] }) }] } }] }) }))
  await page.goto('./planner/#/planner/my-day')
  await page.getByLabel('Add a task').fill('Paint the fence')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Paint the fence', exact: true }).click()
  await page.getByRole('button', { name: 'Write notes and steps with Gemini' }).click()
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(page.getByRole('region', { name: 'Notes and steps from Gemini' })).toHaveCount(0)
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('')
  await expect(page.getByRole('checkbox', { name: 'A step', exact: true })).toHaveCount(0)
})
