import { test, expect, type BrowserContext, type Page } from '@playwright/test'

// Browser tests for #255 (Restyle the apps with Tailwind: top bar, side menu, dark mode, less scrolling).

/** Blocks and counts every request that would leave this computer. */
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

const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const openPlanner = async (page: Page, view = 'my-day') => {
  await page.goto(`./#/planner/${view}`)
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
}
const addTask = async (page: Page, title: string) => {
  await page.getByLabel('Add a task').fill(title)
  await page.getByLabel('Add a task').press('Enter')
  await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
}
const menu = (page: Page) => page.getByRole('navigation', { name: 'Planner' })
const box = async (page: Page, selector: string) => {
  const b = await page.locator(selector).first().boundingBox()
  if (b === null) throw new Error(`${selector} is not on the page`)
  return b
}

test('on a phone the menu is hidden and the add box and first task are on the first screen', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openPlanner(page)
  await addTask(page, 'Book the dentist')
  await page.reload()
  await expect(page.getByText('Loading your tasks…')).toHaveCount(0)
  await expect(menu(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  const add = await box(page, '#add-task')
  const first = await box(page, '.task')
  expect(add.y + add.height, 'add box bottom').toBeLessThanOrEqual(PHONE.height)
  expect(first.y + first.height, 'first task bottom').toBeLessThanOrEqual(PHONE.height)
  expect(first.y, 'first task starts in the top half').toBeLessThan(PHONE.height / 2)
})

test('on a phone the menu button opens the menu, and picking a page, Escape or the backdrop closes it', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openPlanner(page)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
  // The drawer slides in over 0.2 seconds; wait for it to arrive at the left edge.
  await expect.poll(async () => (await box(page, 'nav.sidebar')).x, { timeout: 3000 }).toBeGreaterThanOrEqual(-1)
  await page.getByRole('link', { name: /^Important/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Important' })).toBeVisible()
  await expect(menu(page)).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu(page)).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu(page)).toBeVisible()
  await page.mouse.click(PHONE.width - 10, PHONE.height / 2)
  await expect(menu(page)).toBeHidden()
})

test('on a computer the menu and the task list sit side by side, and task details open beside the list', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openPlanner(page)
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
  await expect(menu(page)).toBeVisible()
  await addTask(page, 'Renew the car registration')
  const nav = await box(page, 'nav.sidebar')
  const main = await box(page, 'main#main')
  expect(nav.x + nav.width, 'menu ends where the list starts').toBeLessThanOrEqual(main.x + 1)
  expect(Math.abs(nav.y - main.y), 'menu and list start at the same height').toBeLessThan(2)
  await page.getByRole('button', { name: 'Renew the car registration', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Task details' })).toBeVisible()
  const main2 = await box(page, 'main#main')
  const detail = await box(page, 'aside.detail')
  expect(detail.x, 'details start right of the list').toBeGreaterThanOrEqual(main2.x + main2.width - 1)
  expect(detail.x + detail.width).toBeLessThanOrEqual(COMPUTER.width + 1)
  expect(detail.y).toBeLessThan(main2.y + main2.height)
  await expect(page.getByRole('list', { name: 'Tasks to do' }).getByRole('button', { name: 'Renew the car registration', exact: true })).toBeVisible()
})

test('the top bar stays visible after scrolling, on a phone and on a computer', async ({ page }) => {
  for (const size of [PHONE, COMPUTER]) {
    await page.setViewportSize(size)
    await openPlanner(page, 'guide')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
    await expect(page.locator('header.topbar')).toBeVisible()
    const bar = await box(page, 'header.topbar')
    expect(Math.abs(bar.y), `top bar at the top at ${size.width}px`).toBeLessThan(1)
  }
})

test('Settings offers Google Drive, and an open task can be closed on a phone', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openPlanner(page, 'settings')
  await expect(page.getByRole('button', { name: 'Keep in this browser' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Use Google Drive' })).toBeVisible()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: /^My Day/ }).click()
  await addTask(page, 'Return the library books')
  await page.getByRole('button', { name: 'Return the library books', exact: true }).click()
  const bar = await box(page, 'header.topbar')
  expect(Math.abs(bar.y), 'top bar at the top').toBeLessThan(1)
  const close = page.locator('.detail').getByRole('button', { name: 'Close' })
  const c = await close.boundingBox()
  expect(c && c.y, 'Close button below the top bar').toBeGreaterThanOrEqual(bar.y + bar.height - 1)
  await close.click()
  await expect(page.locator('.detail')).toHaveCount(0)
})

test('a task added with Repeat set to Weekly shows the repeat icon and comes back a week later when ticked off', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openPlanner(page)
  await page.getByLabel('Add a task').fill('Put the bins out')
  await page.locator('#add-repeat').selectOption('weekly')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  const open = page.getByRole('list', { name: 'Tasks to do' })
  const row = open.locator('li.task', { hasText: 'Put the bins out' })
  await expect(row.locator('.repeat svg')).toBeVisible()
  await expect(page.locator('#add-repeat')).toHaveValue('none')
  await page.getByRole('checkbox', { name: 'Complete: Put the bins out' }).click()
  await expect(page.getByText('Completed (1)')).toBeVisible()
  await page.getByRole('link', { name: /^Tasks/ }).click()
  const next = page.getByRole('list', { name: 'Tasks to do' }).getByRole('button', { name: 'Put the bins out', exact: true })
  await expect(next).toBeVisible()
  await next.click()
  const weekLater = new Date()
  weekLater.setDate(weekLater.getDate() + 7)
  await expect(page.locator('#detail-due')).toHaveValue(isoDate(weekLater))
  await expect(page.locator('#detail-repeat')).toHaveValue('weekly')
})

test('dark mode follows the device, and the pages pass the accessibility scan in light and dark', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const check = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
  }
  /** How light the page background is, 0 (black) to 1 (white), from the computed colour (oklch or rgb). */
  const lightness = () => page.evaluate(() => {
    const c = getComputedStyle(document.documentElement).backgroundColor
    const ok = /oklch\(([\d.]+)(%?)/.exec(c)
    if (ok) return ok[2] === '%' ? Number(ok[1]) / 100 : Number(ok[1])
    const rgb = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c)
    return rgb ? (Number(rgb[1]) + Number(rgb[2]) + Number(rgb[3])) / 765 : -1
  })
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize(COMPUTER)
    await page.goto('./')
    if (scheme === 'dark') expect(await lightness(), 'dark page background').toBeLessThan(0.3)
    else expect(await lightness(), 'light page background').toBeGreaterThan(0.9)
    await check(`${scheme} home`)
    await openPlanner(page)
    if (scheme === 'dark') expect(await lightness(), 'dark Planner background').toBeLessThan(0.3)
    await addTask(page, `Water the ${scheme} plants`)
    await page.getByRole('button', { name: `Water the ${scheme} plants`, exact: true }).click()
    await check(`${scheme} My Day with details open`)
    for (const view of ['important', 'settings', 'transfer', 'guide']) {
      await openPlanner(page, view)
      await check(`${scheme} ${view}`)
    }
    await page.goto('./#/privacy')
    await check(`${scheme} privacy`)
    await page.setViewportSize(PHONE)
    await openPlanner(page)
    await check(`${scheme} phone`)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(menu(page)).toBeVisible()
    await check(`${scheme} phone with the menu open`)
  }
})

// The menu fixes from the restyle code review, in all four apps (src/shared/drawer.ts).
const APPS = [
  { name: 'Planner', start: '#/planner/my-day', link: /^Important/ },
  { name: 'Trip planner', start: '#/trip', link: /^Guide/ },
  { name: 'Menu planner', start: '#/menu', link: /^Guide/ },
  { name: 'Exercise planner', start: '#/exercise', link: /^Guide/ },
]
for (const app of APPS) {
  test(`${app.name}: Back closes the menu, Escape returns to the menu button, Tab stays out of the page behind`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    await page.goto('./' + app.start)
    await expect(page.locator('main#main p[role="status"]')).toHaveCount(0)
    const nav = page.getByRole('navigation', { name: app.name, exact: true })
    const open = async () => {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(nav).toBeVisible()
      await expect.poll(async () => (await nav.boundingBox())?.x ?? -999, { timeout: 3000 }).toBeGreaterThanOrEqual(-1)
    }
    await open()
    await nav.getByRole('link', { name: app.link }).click()
    await expect(nav).toBeHidden()
    await open()
    await page.goBack()
    await expect(nav).toBeHidden()
    await expect(page.locator('div.planner')).toHaveClass('planner')

    await open()
    await nav.getByRole('link').last().focus()
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('main, .detail') === null), 'Tab left the menu for the page behind').toBe(true)
    await nav.getByRole('link').first().focus()
    await page.keyboard.press('Escape')
    await expect(nav).toBeHidden()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
  })
}

test('task details: Close sits beside the heading, which lines up with the page heading', async ({ page }) => {
  await page.setViewportSize(COMPUTER)
  await openPlanner(page)
  await addTask(page, 'Line up the headings')
  await page.getByRole('button', { name: 'Line up the headings', exact: true }).click()
  const h1 = await box(page, 'main h1')
  const h2 = await box(page, '#detail-title')
  expect(Math.abs((h1.y + h1.height / 2) - (h2.y + h2.height / 2)), 'heading centres').toBeLessThanOrEqual(8)
  const close = await box(page, '.detail-head button')
  expect(Math.abs(close.y - h2.y), 'Close on the heading line').toBeLessThanOrEqual(16)
})

test('on a phone, with a task open, Tab from the open menu never reaches the task details behind it', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await openPlanner(page)
  await addTask(page, 'Behind the menu')
  await page.getByRole('button', { name: 'Behind the menu', exact: true }).click()
  await expect(page.locator('aside.detail')).toBeVisible()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu(page)).toBeVisible()
  await expect.poll(async () => (await box(page, 'nav.sidebar')).x, { timeout: 3000 }).toBeGreaterThanOrEqual(-1)
  await menu(page).getByRole('link').last().focus()
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('main, .detail') === null), `Tab ${i + 1}`).toBe(true)
  }
})
