import { test, expect } from '@playwright/test'

const card = '# csvExport.ts\n\n**File:** `src/planner/csvExport.ts`\n\n## Purpose\nSaves the tasks as a spreadsheet.\n\n## Rules\n- **rows**: one row per task.'

test('Gemini (mocked) drafts a spec card from a task; it shows first, then goes into the notes, where it can be edited', async ({ page }) => {
  const asked: string[] = []
  await page.addInitScript(() => window.localStorage.setItem('apps:gemini-key', 'made-up-test-key'))
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: '```markdown\n' + card + '\n```' }] } }] }) })
  })
  await page.goto('./builder/#/builder/list/tasks')
  await page.getByLabel('Add a task').fill('Export tasks as a spreadsheet')
  await page.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'Export tasks as a spreadsheet', exact: true }).click()
  await page.getByRole('button', { name: 'Draft a spec card with Gemini' }).click()
  const offer = page.getByRole('region', { name: 'Spec card from Gemini' })
  await expect(offer.locator('pre')).toHaveText(card)
  expect(asked[0]).toContain('Task: Export tasks as a spreadsheet')
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('')

  await offer.getByRole('button', { name: 'Add to the notes' }).click()
  const notes = page.getByLabel('Notes', { exact: true })
  await expect(notes).toHaveValue('## Spec card\n\n' + card)
  // It can be edited like any notes, and the edit is kept.
  await notes.press('End')
  await notes.pressSequentially('\n- **header**: the first row names the columns.')
  await page.locator('aside.detail').getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Export tasks as a spreadsheet', exact: true }).click()
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue('## Spec card\n\n' + card + '\n- **header**: the first row names the columns.')
})
