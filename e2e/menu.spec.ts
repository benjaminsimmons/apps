import { readFileSync, writeFileSync } from 'node:fs'
import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// Browser tests for #258 (Menu planner app). All meals, shops and dates are made up.

async function guardNetwork(context: BrowserContext) {
  const external: string[] = []
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (['localhost', '127.0.0.1'].includes(url.hostname) || url.protocol === 'blob:' || url.protocol === 'data:') return route.continue()
    external.push(url.href)
    return route.abort()
  })
  return external
}

let external: string[] = []
test.beforeEach(async ({ context }) => {
  external = await guardNetwork(context)
})
test.afterEach(() => {
  expect(external, 'requests that left localhost').toEqual([])
})

const PHONE = { width: 390, height: 844 }
const COMPUTER = { width: 1280, height: 800 }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const inDays = (n: number) => iso(new Date(Date.now() + n * 86_400_000))
/** A date as it would be said with numbers, day first: `5/1/2027`. Always has the year, so no year guessing is involved. */
const spoken = (n: number) => {
  const [y, m, d] = inDays(n).split('-')
  return `${Number(d)}/${Number(m)}/${y}`
}

const openMenuApp = async (page: Page, view = '') => {
  await page.goto(`./menu/#/menu${view === '' ? '' : '/' + view}`)
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
}
const nav = (page: Page) => page.getByRole('navigation', { name: 'Menu planner' })
type Item = { name: string; amount?: string; shop?: string; aisle: string }
const makeMeal = async (page: Page, name: string, items: Item[]) => {
  await openMenuApp(page, 'meals')
  await page.getByLabel('New meal').fill(name)
  await page.getByRole('button', { name: 'Add meal' }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  for (const item of items) {
    const form = page.locator('form.ingredient-form')
    await form.getByLabel('Ingredient', { exact: true }).fill(item.name)
    if (item.amount) await form.getByLabel('Amount').fill(item.amount)
    if (item.shop) await form.getByLabel('Shop').fill(item.shop)
    await form.getByLabel('Aisle').selectOption({ label: item.aisle })
    await form.getByRole('button', { name: 'Add ingredient' }).click()
    await expect(page.locator('ul.ingredients .name').last()).toHaveText(item.name)
  }
}
const SPAG: Item[] = [{ name: 'Beef mince', amount: '500 g', shop: 'ALDI', aisle: 'Meat' }, { name: 'Spaghetti', amount: '1 packet', shop: 'ALDI', aisle: 'Pantry' }]
const SALAD: Item[] = [{ name: 'Chicken thighs', amount: '400 g', shop: 'Coles', aisle: 'Meat' }, { name: 'Cos lettuce', amount: '1', shop: 'ALDI', aisle: 'Fruit and veg' }]
const FISH: Item[] = [{ name: 'Frozen fish fillets', amount: '1 box', shop: 'Coles', aisle: 'Frozen' }]
const threeMealsPicked = async (page: Page) => {
  await makeMeal(page, 'Spaghetti bolognese', SPAG)
  await makeMeal(page, 'Chicken salad', SALAD)
  await makeMeal(page, 'Fish and chips', FISH)
  await openMenuApp(page, 'pick')
  for (const name of ['Spaghetti bolognese', 'Chicken salad', 'Fish and chips']) await page.getByRole('checkbox', { name }).check()
  await expect(page.locator('p.picked-count')).toHaveText('3 of 7 picked')
}
const typeDates = async (page: Page, words: string) => {
  await page.getByLabel('Foods and their dates').fill(words)
  await page.getByRole('button', { name: 'Read the dates' }).click()
}
const planNames = (page: Page) => page.locator('ol.week-plan .meal-name')

test('the app list links to the Menu planner', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Menu planner', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'This week' })).toBeVisible()
  await expect(page).toHaveTitle('Menu planner')
})

test('a meal and its ingredients are kept after a reload', async ({ page }) => {
  await makeMeal(page, 'Spaghetti bolognese', SPAG)
  await expect(page.locator('ul.ingredients .facts').first()).toHaveText('500 g · ALDI · Meat')
  await page.reload()
  await expect(page.locator('ul.ingredients .name')).toHaveText(['Beef mince', 'Spaghetti'])
  await nav(page).getByRole('link', { name: /Meals/ }).click()
  await expect(page.locator('ul.meal-list')).toContainText('Spaghetti bolognese')
  await expect(nav(page).getByRole('link', { name: /Meals/ }).locator('.count')).toHaveText('1')
})

test('the shopping list is sorted by shop, then grouped by aisle within each shop', async ({ page }) => {
  await threeMealsPicked(page)
  await nav(page).getByRole('link', { name: /Shopping list/ }).click()
  const shops = page.locator('section.shop')
  await expect(shops.locator('h2')).toHaveText(['ALDI', 'Coles'])
  await expect(shops.nth(0).locator('h3')).toHaveText(['Fruit and veg', 'Meat', 'Pantry'])
  await expect(shops.nth(1).locator('h3')).toHaveText(['Meat', 'Frozen'])
  await expect(shops.nth(1).locator('.shopping-items .name')).toHaveText(['Chicken thighs', 'Frozen fish fillets'])
})

test('typed best-before dates put the week in order, and the order can be changed by hand and kept', async ({ page }) => {
  await threeMealsPicked(page)
  await openMenuApp(page)
  await expect(planNames(page)).toHaveText(['Spaghetti bolognese', 'Chicken salad', 'Fish and chips'])
  await openMenuApp(page, 'dates')
  await typeDates(page, `chicken ${spoken(1)}, lettuce ${spoken(1)}, mince ${spoken(3)}, fish ${spoken(5)}`)
  await expect(page.getByRole('status')).toContainText('Saved: Chicken thighs')
  await expect(page.getByLabel('Beef mince')).toHaveValue(inDays(3))
  await nav(page).getByRole('link', { name: /This week/ }).click()
  await expect(planNames(page)).toHaveText(['Chicken salad', 'Spaghetti bolognese', 'Fish and chips'])
  await expect(page.getByText('Meals with the soonest best-before dates come first.')).toBeVisible()
  await page.getByRole('button', { name: 'Move Fish and chips earlier' }).click()
  await expect(planNames(page)).toHaveText(['Chicken salad', 'Fish and chips', 'Spaghetti bolognese'])
  await page.reload()
  await expect(planNames(page)).toHaveText(['Chicken salad', 'Fish and chips', 'Spaghetti bolognese'])
  await expect(page.getByText('In the order you set.')).toBeVisible()
  await page.getByRole('button', { name: 'Sort by best-before dates' }).click()
  await expect(planNames(page)).toHaveText(['Chicken salad', 'Spaghetti bolognese', 'Fish and chips'])
})

test('a food the app cannot match is offered with a choice of this week’s food', async ({ page }) => {
  await threeMealsPicked(page)
  await openMenuApp(page, 'dates')
  await typeDates(page, `greens ${spoken(2)}`)
  const pick = page.locator('div.unmatched select')
  await pick.selectOption({ label: 'Cos lettuce' })
  await page.locator('div.unmatched').getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('div.unmatched')).toHaveCount(0)
  await expect(page.getByLabel('Cos lettuce')).toHaveValue(inDays(2))
})

test('speaking the dates fills the box and saves them (fake microphone)', async ({ page }) => {
  const words = `mince meat ${spoken(2)}, chicken ${spoken(1)}`
  await page.addInitScript((heard: string) => {
    class FakeRecognition {
      lang = ''
      continuous = true
      interimResults = true
      onresult: ((event: { results: { transcript: string }[][] }) => void) | null = null
      onerror: ((event: { error: string }) => void) | null = null
      onend: (() => void) | null = null
      start(): void {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: heard }]] })
          this.onend?.()
        }, 50)
      }
      stop(): void {
        this.onend?.()
      }
    }
    Object.assign(window, { SpeechRecognition: FakeRecognition, webkitSpeechRecognition: FakeRecognition })
  }, words)
  await threeMealsPicked(page)
  await openMenuApp(page, 'dates')
  await page.getByRole('button', { name: 'Speak the dates' }).click()
  await expect(page.getByLabel('Foods and their dates')).toHaveValue(words)
  await expect(page.getByLabel('Beef mince')).toHaveValue(inDays(2))
  await expect(page.getByLabel('Chicken thighs')).toHaveValue(inDays(1))
  await expect(page.getByRole('button', { name: 'Speak the dates' })).toBeVisible()
})

test('where the browser cannot listen, the page says to type instead', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined })
  })
  await threeMealsPicked(page)
  await openMenuApp(page, 'dates')
  await expect(page.getByText(/^This browser cannot listen/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Speak the dates' })).toHaveCount(0)
})

test('words the app cannot read are read by Gemini (mocked) when a key is saved', async ({ page }) => {
  const asked: string[] = []
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = JSON.stringify([{ item: 'the mince', date: inDays(4) }])
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await threeMealsPicked(page)
  await openMenuApp(page, 'dates')
  await typeDates(page, 'the mince is good till the weekend after next')
  await expect(page.getByText(/add your own Gemini key in Settings/)).toBeVisible()
  await openMenuApp(page, 'settings')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await openMenuApp(page, 'dates')
  await typeDates(page, 'the mince is good till the weekend after next')
  await page.getByRole('button', { name: 'Ask Gemini to read it' }).click()
  await expect(page.getByLabel('Beef mince')).toHaveValue(inDays(4))
  expect(asked).toHaveLength(1)
  expect(asked[0]).toContain('the weekend after next')
})

test('the Preferences box in Settings is kept and sent to Gemini (mocked) with the allergies and foods to avoid', async ({ page }) => {
  const asked: string[] = []
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: '[]' }] } }] }) })
  })
  await openMenuApp(page, 'settings')
  await page.getByLabel("Foods we don't eat").fill('onion')
  await page.getByLabel('Allergies').fill('peanuts')
  await page.getByLabel('Preferences', { exact: true }).fill('Keto; we like beef, chicken, tuna and salmon; one protein and 3 veg')
  await page.getByRole('button', { name: 'Save preferences' }).click()
  await expect(page.getByText('Preferences saved.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(page.getByLabel('Preferences', { exact: true })).toHaveValue('Keto; we like beef, chicken, tuna and salmon; one protein and 3 veg')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await openMenuApp(page, 'meals')
  await page.getByText('Suggest meals with Gemini').click()
  await page.getByLabel('What would you like?').fill('quick dinners')
  await page.getByRole('button', { name: 'Ask Gemini' }).click()
  await expect.poll(() => asked.length).toBe(1)
  const prompt = (JSON.parse(asked[0]) as { contents: { parts: { text: string }[] }[] }).contents[0].parts[0].text
  expect(prompt).toContain('Their preferences, in their own words: "Keto; we like beef, chicken, tuna and salmon; one protein and 3 veg".')
  expect(prompt).toContain('Allergies in the household: peanuts.')
  expect(prompt).toContain('They do not eat: onion.')
})

test('Ask an AI (Gemini mocked): a changed file is applied and undone, and a built page opens boxed in, is saved and reopens', async ({ page }) => {
  const replies: string[] = []
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const text = replies.shift() ?? ''
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await makeMeal(page, 'Spaghetti bolognese', SPAG)
  await openMenuApp(page, 'settings')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  const stored = async () => JSON.parse(await page.evaluate(() => window.localStorage.getItem('apps:menu.json') ?? '{}')) as { meals: { id: string; name: string; updatedAt: string; deleted?: boolean }[]; pages?: { name: string }[] }
  const mine = await stored()
  const file = { ...mine, meals: [...mine.meals.map((m) => ({ ...m, name: 'Spag bol' })), { id: 'gemini-soup', name: 'Leek soup', ingredients: [], updatedAt: mine.meals[0].updatedAt }] }
  replies.push('```json\n' + JSON.stringify(file) + '\n```')
  await openMenuApp(page, 'transfer')
  await page.getByRole('button', { name: 'Ask Gemini here' }).click()
  await page.getByRole('button', { name: "Apply Gemini's changes" }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Applied' })).toHaveText("Applied Gemini's changes: 2 items changed.")
  await expect.poll(async () => (await stored()).meals.filter((m) => m.deleted !== true).map((m) => m.name)).toEqual(['Spag bol', 'Leek soup'])
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'undone' })).toHaveText("Gemini's changes were undone.")
  await expect.poll(async () => (await stored()).meals.filter((m) => m.deleted !== true).map((m) => m.name)).toEqual(['Spaghetti bolognese'])

  const html = '<!DOCTYPE html><html><body><h1>My week chart</h1><p id="net">waiting</p><script>'
    + 'fetch("https://example.test/steal").then(function () { document.getElementById("net").textContent = "reached" }, function () { document.getElementById("net").textContent = "blocked" })'
    + '</script></body></html>'
  replies.push('```html\n' + html + '\n```')
  await page.getByRole('radio', { name: 'Build a screen of my own' }).check()
  await page.getByLabel('What do you want?').fill('A chart of my week')
  await page.getByRole('button', { name: 'Ask Gemini here' }).click()
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: "Open Gemini's page" }).click()])
  const boxed = tab.frameLocator('iframe')
  await expect(boxed.getByRole('heading', { name: 'My week chart' })).toBeVisible()
  await expect(boxed.locator('#net')).toHaveText('blocked')
  expect(await tab.locator('iframe').getAttribute('sandbox')).not.toContain('allow-same-origin')
  await tab.close()
  await page.getByRole('button', { name: 'Save this page' }).click()
  await expect(page.getByLabel('Page name')).toHaveValue('A chart of my week')
  await page.getByRole('button', { name: 'Save page' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Page saved' })).toHaveText('Page saved.')
  await expect.poll(async () => (await stored()).pages?.map((p) => p.name)).toEqual(['A chart of my week'])
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 3, name: 'Saved pages' })).toBeVisible()
  const [again] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Open A chart of my week' }).click()])
  await expect(again.frameLocator('iframe').getByRole('heading', { name: 'My week chart' })).toBeVisible()
})

test('a backup can be downloaded and restored into an empty app, bringing every meal back', async ({ page }) => {
  await threeMealsPicked(page)
  await nav(page).getByRole('link', { name: 'Import and export' }).click()
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()])
  expect(backup.suggestedFilename()).toBe(`menu-backup-${iso(new Date())}.json`)
  const path = await backup.path()
  expect(JSON.parse(readFileSync(path, 'utf8')).meals).toHaveLength(3)
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await openMenuApp(page, 'meals')
  await expect(page.getByText('No meals yet. Add your first one above.')).toBeVisible()
  await openMenuApp(page, 'transfer')
  await page.getByLabel('Choose a backup file').setInputFiles(path)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Backup restored' })).toHaveText('Backup restored: 3 meals.')
  await expect(page.getByRole('heading', { level: 1, name: 'Import and export' })).toBeVisible()
  await openMenuApp(page)
  await expect(planNames(page)).toHaveText(['Spaghetti bolognese', 'Chicken salad', 'Fish and chips'])
})

test('restoring a backup brings back its food preferences, Preferences text and extra items', async ({ page }, testInfo) => {
  await openMenuApp(page)
  const file = testInfo.outputPath('menu-with-prefs.json')
  const at = '2026-01-01T00:00:00.000Z'
  writeFileSync(file, JSON.stringify({
    version: 1, meals: [], weeks: [],
    prefs: [{ id: 'household', updatedAt: at, avoid: ['onion'], allergies: ['peanuts'], level: 'simple' }],
    likes: [{ id: 'household', updatedAt: at, text: 'Keto; one protein and 3 veg' }],
    extras: [{ id: 'e1', updatedAt: at, name: 'Toilet paper', shop: '', aisle: 'other' }],
  }))
  await openMenuApp(page, 'settings')
  await page.getByLabel("Foods we don't eat").fill('garlic')
  await page.getByRole('button', { name: 'Save preferences' }).click()
  await openMenuApp(page, 'transfer')
  await page.getByLabel('Choose a backup file').setInputFiles(file)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Backup restored' })).toBeVisible()
  await openMenuApp(page, 'settings')
  await expect(page.getByLabel("Foods we don't eat")).toHaveValue('onion')
  await expect(page.getByLabel('Allergies')).toHaveValue('peanuts')
  await expect(page.getByLabel('Preferences', { exact: true })).toHaveValue('Keto; one protein and 3 veg')
  await openMenuApp(page, 'extras')
  await expect(page.getByText('Toilet paper').first()).toBeVisible()
})

test('when the saved meals cannot be read, restoring a backup replaces them and they stay after a reload', async ({ page }, testInfo) => {
  await openMenuApp(page)
  await page.evaluate(() => window.localStorage.setItem('apps:menu.json', 'not a menu file'))
  await page.reload()
  await expect(page.getByText('Your saved meals could not be read. Restore a backup from Import and export.')).toBeVisible()
  const stamp = new Date().toISOString()
  const backup = {
    version: 1,
    meals: [{ id: 'soup', name: 'Pumpkin soup', ingredients: [{ id: 'k1', name: 'Pumpkin', amount: '1', shop: 'ALDI', aisle: 'veg' }], updatedAt: stamp }],
    weeks: [],
  }
  const file = testInfo.outputPath('menu-backup.json')
  writeFileSync(file, JSON.stringify(backup))
  await nav(page).getByRole('link', { name: 'Import and export' }).click()
  await page.getByLabel('Choose a backup file').setInputFiles(file)
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Backup restored' })).toHaveText('Backup restored: 1 meal.')
  await expect(page.locator('.save-state')).toHaveText('Saved')
  await openMenuApp(page, 'meals')
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(page.locator('ul.meal-list')).toContainText('Pumpkin soup')
  expect(await page.evaluate(() => window.localStorage.getItem('apps:menu.unreadable.json'))).toBe('not a menu file')
})

test('a meal marked as a favourite comes first in the meal list and when picking, and only favourites can be shown', async ({ page }) => {
  await threeMealsPicked(page)
  await openMenuApp(page, 'meals')
  const names = page.locator('.meal-list .name')
  const before = await names.allTextContents()
  const last = before[before.length - 1]
  await page.getByRole('button', { name: 'Favourite: ' + last }).click()
  await expect(page.getByRole('button', { name: 'Favourite: ' + last })).toHaveAttribute('aria-pressed', 'true')
  await expect(names.first()).toHaveText(last)
  await page.getByLabel('Only favourites').check()
  await expect(names).toHaveText([last])
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(names.first()).toHaveText(last)
  await openMenuApp(page, 'pick')
  await expect(page.locator('.pick-list li label').first()).toHaveText(last + ' Favourite')
})

test('pick a varied week fills the empty places with a mix of proteins, keeps the meals already ticked, and the picks stay editable', async ({ page }) => {
  await makeMeal(page, 'Spaghetti bolognese', SPAG)
  await makeMeal(page, 'Chicken salad', SALAD)
  await makeMeal(page, 'Fish and chips', FISH)
  await makeMeal(page, 'Lentil curry', [{ name: 'Red lentils', amount: '1 cup', aisle: 'Pantry' }])
  await openMenuApp(page, 'pick')
  await page.getByRole('checkbox', { name: 'Spaghetti bolognese' }).check()
  await page.getByRole('button', { name: 'Pick a varied week' }).click()
  await expect(page.getByRole('status')).toHaveText('Meals picked. Untick any you do not want, and tick others in their place.')
  await expect(page.locator('p.picked-count')).toHaveText('4 of 7 picked')
  for (const name of ['Spaghetti bolognese', 'Chicken salad', 'Fish and chips', 'Lentil curry']) await expect(page.getByRole('checkbox', { name })).toBeChecked()
  const mix = page.locator('p.week-mix')
  for (const part of ['beef 1', 'chicken 1', 'fish 1', 'vegetarian 1']) await expect(mix).toContainText(part)
  await page.getByRole('checkbox', { name: 'Fish and chips' }).uncheck()
  await expect(page.locator('p.picked-count')).toHaveText('3 of 7 picked')
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(page.locator('p.picked-count')).toHaveText('3 of 7 picked')
  await expect(page.getByRole('checkbox', { name: 'Fish and chips' })).not.toBeChecked()
})

test('the shop list in Settings can be added to, put in order, renamed and trimmed, and a shop typed on an ingredient joins it', async ({ page }) => {
  await makeMeal(page, 'Spaghetti bolognese', SPAG)
  await makeMeal(page, 'Chicken salad', SALAD)
  await openMenuApp(page, 'settings')
  const names = page.locator('ol.shop-list .name')
  await expect(names).toHaveText(['ALDI', 'Coles'])
  await page.getByLabel('New shop').fill('Woolworths')
  await page.getByRole('button', { name: 'Add shop' }).click()
  await expect(names).toHaveText(['ALDI', 'Coles', 'Woolworths'])
  await page.getByRole('button', { name: 'Move Woolworths up' }).click()
  await expect(names).toHaveText(['ALDI', 'Woolworths', 'Coles'])
  await page.getByRole('button', { name: 'Rename ALDI' }).click()
  await page.getByLabel('New name for ALDI').fill('Aldi Stores')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(names).toHaveText(['Aldi Stores', 'Woolworths', 'Coles'])
  await page.getByRole('button', { name: 'Remove Coles' }).click()
  await expect(names).toHaveText(['Aldi Stores', 'Woolworths'])
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(names).toHaveText(['Aldi Stores', 'Woolworths'])
  await openMenuApp(page, 'meals')
  await page.getByRole('link', { name: 'Spaghetti bolognese' }).click()
  await expect(page.locator('ul.ingredients')).toContainText('Aldi Stores')
  await expect(page.locator('form.ingredient-form datalist option')).toHaveCount(2)
  const form = page.locator('form.ingredient-form')
  await form.getByLabel('Ingredient', { exact: true }).fill('Onion')
  await form.getByLabel('Shop').fill('Farmers market')
  await form.getByRole('button', { name: 'Add ingredient' }).click()
  await expect(page.locator('ul.ingredients .name').last()).toHaveText('Onion')
  await openMenuApp(page, 'settings')
  await expect(names).toHaveText(['Aldi Stores', 'Woolworths', 'Farmers market'])
})

test('a pasted receipt is read by the app, checked line by line, and ticks off the shopping list and saves new extra items', async ({ page }) => {
  await threeMealsPicked(page)
  await nav(page).getByRole('link', { name: 'Scan a receipt' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Scan a receipt' })).toBeVisible()
  await page.getByLabel('Receipt text').fill('ALDI\nBEEF MINCE 500G    7.99\nMILK 2L    3.10\nTOTAL    11.09\nEFTPOS    11.09')
  await page.getByRole('button', { name: 'Read the text', exact: true }).click()
  await expect(page.getByLabel('Shop', { exact: true })).toHaveValue('ALDI')
  await expect(page.getByLabel('Line 1', { exact: true })).toHaveValue('Beef mince 500g')
  await expect(page.getByLabel('What to do with line 1')).toHaveValue('have:beef mince')
  await expect(page.getByLabel('What to do with line 2')).toHaveValue('extra')
  await expect(page.getByLabel('Line 3', { exact: true })).toHaveCount(0)
  await page.getByLabel('Line 2', { exact: true }).fill('Milk')
  await page.getByLabel('Aisle for line 2').selectOption({ label: 'Dairy and eggs' })
  await page.getByRole('button', { name: 'Save these' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved. Ticked off the shopping list: 1. New extra items: 1.')
  await openMenuApp(page, 'shopping')
  await expect(page.locator('main')).toContainText('Ticked off')
  await openMenuApp(page, 'extras')
  await expect(page.locator('ul.extras .name')).toHaveText(['Milk'])
  await expect(page.locator('ul.extras .facts')).toHaveText(['ALDI, Dairy and eggs'])
})

test('with a Gemini key a messy receipt is read by Gemini (mocked), sending only its text, and nothing is saved until Save these', async ({ page }) => {
  const asked: string[] = []
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    asked.push(route.request().postData() ?? '')
    const text = JSON.stringify({ shop: 'Coles', items: ['Chicken thighs', 'Dish soap'] })
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) })
  })
  await threeMealsPicked(page)
  await openMenuApp(page, 'settings')
  await page.getByLabel('Your Gemini key').fill('made-up-test-key')
  await page.getByRole('button', { name: 'Save key' }).click()
  await openMenuApp(page, 'receipt')
  await page.getByLabel('Receipt text').fill('CH1CKEN TH1GHS 8.40\nD1SH S0AP 2.20')
  await page.getByRole('button', { name: 'Read the text with Gemini' }).click()
  await expect(page.getByLabel('Shop', { exact: true })).toHaveValue('Coles')
  await expect(page.getByLabel('What to do with line 1')).toHaveValue('have:chicken thigh')
  const prompt = (JSON.parse(asked[0]) as { contents: { parts: { text: string }[] }[] }).contents[0].parts[0].text
  expect(prompt).toContain('The receipt:\nCH1CKEN TH1GHS 8.40\nD1SH S0AP 2.20')
  expect(prompt).not.toContain('Spaghetti')
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await openMenuApp(page, 'extras')
  await expect(page.locator('ul.extras')).toHaveCount(0)
})

test('the guide and how-it-works pages open from the menu', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openMenuApp(page)
  await nav(page).getByRole('link', { name: 'Guide' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Menu planner user guide' })).toBeVisible()
  await nav(page).getByRole('link', { name: 'How it works' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'How Menu planner works' })).toBeVisible()
})

test('on a computer the left menu can be hidden, giving the page the full width, and stays hidden after a reload', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openMenuApp(page)
  const main = page.locator('main#main')
  const before = (await main.boundingBox())?.width ?? 0
  await expect(page.getByRole('button', { name: 'Show menu' })).toBeHidden()
  await page.getByRole('button', { name: 'Hide menu' }).click()
  await expect(nav(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Show menu' })).toBeFocused()
  const after = (await main.boundingBox())?.width ?? 0
  expect(after, 'the page takes the whole width').toBeGreaterThan(COMPUTER.width - 20)
  expect(after).toBeGreaterThan(before)
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(nav(page)).toBeHidden()
  await page.getByRole('button', { name: 'Show menu' }).click()
  await expect(nav(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show menu' })).toBeHidden()
  await page.reload()
  await expect(nav(page)).toBeVisible()
})

test('on a phone the hide and show buttons are not shown and the drawer still opens', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openMenuApp(page)
  await page.evaluate(() => localStorage.setItem('menu-nav-hidden', 'true'))
  await page.reload()
  await expect(page.getByText('Loading your meals…')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show menu' })).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(nav(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hide menu' })).toBeHidden()
})

test('on a phone the menu is hidden and the week fits the screen', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await threeMealsPicked(page)
  await openMenuApp(page)
  await expect(nav(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'This week' })).toBeInViewport()
  await expect(page.locator('ol.week-plan li').first()).toBeInViewport()
  await expect(page.locator('.topbar .brand')).toHaveText('Menu planner')
  for (const view of ['', 'shopping', 'dates', 'pick']) {
    await openMenuApp(page, view)
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(width, `no sideways scrolling on ${view || 'the week'}`).toBeLessThanOrEqual(PHONE.width)
  }
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(nav(page)).toBeVisible()
  await nav(page).getByRole('link', { name: /Shopping list/ }).click()
  await expect(nav(page)).toBeHidden()
})

test('on an iPhone each ingredient name takes its whole row and is not broken mid-word', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await makeMeal(page, 'Chicken salad', SALAD)
  const rows = page.locator('ul.ingredients li')
  await expect(rows).toHaveCount(2)
  for (let i = 0; i < 2; i++) {
    const row = await rows.nth(i).boundingBox()
    const name = await rows.nth(i).locator('.name').boundingBox()
    if (row === null || name === null) throw new Error('ingredient row is not on the page')
    expect(name.width, 'name box as wide as its row, less the padding').toBeGreaterThanOrEqual(row.width - 26)
  }
  const chicken = rows.locator('.name', { hasText: 'Chicken thighs' })
  const lines = await chicken.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))
  expect(lines, '"Chicken thighs" fits on one line').toBeLessThan(1.5)
})

test('the Menu planner passes the accessibility scan in light and dark, on a computer and a phone', async ({ page }) => {
  test.setTimeout(180_000) // about 22 scans in two colour schemes
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const check = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
  }
  await page.setViewportSize(COMPUTER)
  await threeMealsPicked(page)
  await openMenuApp(page, 'dates')
  await typeDates(page, `chicken ${spoken(-1)}, mince ${spoken(3)}`)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize(COMPUTER)
    for (const view of ['', 'pick', 'meals', 'shopping', 'freezer', 'dates', 'transfer', 'settings', 'guide', 'how-it-works']) {
      await openMenuApp(page, view)
      await check(`${scheme} ${view || 'week'}`)
    }
    await openMenuApp(page, 'meals')
    await page.locator('ul.meal-list a', { hasText: 'Spaghetti bolognese' }).click()
    await page.getByRole('button', { name: 'Change Beef mince' }).click()
    await page.getByText('Meal options').click()
    await check(`${scheme} meal page with a change open`)
    await openMenuApp(page, 'dates')
    await typeDates(page, `greens ${spoken(2)}`)
    await check(`${scheme} dates with a food to choose`)
    await page.setViewportSize(PHONE)
    await openMenuApp(page)
    await check(`${scheme} phone`)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(nav(page)).toBeVisible()
    await check(`${scheme} phone with the menu open`)
    await page.getByRole('button', { name: 'Close menu' }).click()
  }
})

test('on a phone, the shopping list starts near the top, adds up amounts, and a tap on a row ticks it off', async ({ page }) => {
  await threeMealsPicked(page)
  await page.setViewportSize({ width: 375, height: 667 })
  await openMenuApp(page, 'shopping')
  const rows = page.locator('section.shop .shopping-items li')
  expect((await rows.first().boundingBox())!.y, 'the first item is on the first screen').toBeLessThan(400)
  expect((await rows.first().boundingBox())!.height).toBeLessThan(80)
  const before = await rows.count()
  const first = await rows.first().locator('.name').textContent()
  await page.screenshot({ path: 'test-results/menu-shopping.png' })
  await rows.first().locator('.name').click()
  await expect(rows).toHaveCount(before - 1)
  await expect(page.locator('section.have .name')).toHaveText([first ?? ''])
  await page.locator('section.have label').click()
  await expect(rows).toHaveCount(before)
  await page.getByLabel('Add an item').fill('Toilet paper')
  await page.getByText('Shop and aisle').click()
  await page.getByLabel('Shop', { exact: true }).fill('ALDI')
  await page.screenshot({ path: 'test-results/menu-shopping-add.png' })
  await page.getByRole('button', { name: 'Add to list' }).click()
  await expect(rows).toHaveCount(before + 1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
