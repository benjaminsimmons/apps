import { test, expect } from '@playwright/test'

// In the past, so the changes made now are the newest and win when Planner merges.
const at = '2026-01-01T00:00:00.000Z'
const task = (id: string, listId: string, title: string) => ({ id, listId, title, done: false, important: false, myDay: null, due: null, remind: null,
  repeat: 'none', notes: '', steps: [], priority: '', focusId: null, createdAt: at, completedAt: null, updatedAt: at })
const start = {
  version: 1,
  lists: [{ id: 'home', name: 'Home', areaId: null, updatedAt: at }, { id: 'shop', name: 'Shopping', areaId: null, updatedAt: at }],
  tasks: [task('t1', 'shop', 'Buy paint'), task('t2', 'home', 'Paint the fence')],
  areas: [{ id: 'a1', name: 'Weekend', updatedAt: at }],
  plans: [{ id: 'p1', name: 'March', goal: 'Fix the garden', start: '2026-01-01', end: '2026-01-14', finished: false, updatedAt: at }],
  fields: [{ id: 'f1', name: 'Cost', type: 'number', updatedAt: at }],
  settings: { extras: true },
}

test('Change in bulk (Gemini mocked) reads and changes every task field, and a list\'s area', async ({ page }) => {
  const asked: string[] = []
  await page.addInitScript((data) => {
    window.localStorage.setItem('apps:gemini-key', 'made-up-test-key')
    if (window.localStorage.getItem('apps:planner.json') === null) window.localStorage.setItem('apps:planner.json', data)
  }, JSON.stringify(start))
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = JSON.stringify([
      { kind: 'editTask', task: 't2', notes: 'Two coats', priority: 'high', focus: 'p1', size: 'M', custom: { f1: 40 } },
      { kind: 'setListArea', list: 'home', area: 'a1' },
    ])
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await page.goto('./planner/#/planner/bulk')
  await page.getByLabel('What should change?').fill('get the fence ready for March')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await expect(page.getByLabel('Change "Paint the fence": notes "Two coats", priority high, put it in the Focus plan "March", size M, "Cost" "40"')).toBeChecked()
  await expect(page.getByLabel('Put the list "Home" in the area "Weekend"')).toBeChecked()
  // Gemini was sent the areas, plans and custom fields, so it could name them.
  const sent = JSON.parse(asked[0]) as { contents: { parts: { text: string }[] }[] }
  const prompt = sent.contents[0].parts[0].text
  expect(prompt).toContain('Their areas, as JSON: [{"id":"a1","name":"Weekend"}]')
  expect(prompt).toContain('"name":"Cost","type":"number"')

  await page.getByRole('button', { name: 'Make these changes' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Made' })).toHaveText('Made 2 changes.')
  const saved = async () => JSON.parse(await page.evaluate(() => window.localStorage.getItem('apps:planner.json') ?? '{}')) as typeof start
  await expect.poll(async () => (await saved()).tasks.find((t) => t.id === 't2')).toMatchObject({ notes: 'Two coats', priority: 'high', focusId: 'p1', estimate: 'M', custom: { f1: 40 } })
  expect((await saved()).lists.find((l) => l.id === 'home')?.areaId).toBe('a1')

  // Undo puts both back.
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect.poll(async () => (await saved()).tasks.find((t) => t.id === 't2')?.notes).toBe('')
  expect((await saved()).lists.find((l) => l.id === 'home')?.areaId).toBeNull()
})
