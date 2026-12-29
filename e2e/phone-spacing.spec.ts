import { expect, test, type Page } from '@playwright/test'

/** Pairs of controls nearer than 4 pixels, on the page with every folded part open. */
const touching = (page: Page) => page.evaluate(() => {
  document.querySelectorAll('main details').forEach((d) => { (d as HTMLDetailsElement).open = true })
  const all = [...document.querySelectorAll('main button, main input, main select, main textarea, main a, main summary')]
    .filter((e) => e.getBoundingClientRect().width > 0 && e.closest('p, .app-version') === null && e.closest('label') === null)
  const name = (e: Element) => e.tagName + ' ' + (e.id || (e.textContent ?? '').slice(0, 30))
  return all.flatMap((a, i) => all.slice(i + 1).filter((b) => {
    if (a.contains(b)) return false
    const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()]
    return Math.max(p.left - q.right, q.left - p.right) < 4 && Math.max(p.top - q.bottom, q.top - p.bottom) < 4
  }).map((b) => name(a) + ' and ' + name(b)))
})

for (const address of ['planner/advanced-search', 'planner/transfer', 'menu/transfer', 'menu/shopping', 'menu/extras', 'exercise/transfer', 'trip/transfer', 'retirement', 'retirement/checks']) {
  test(`${address}: on a phone no controls touch and the page does not slide sideways`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    // An app's first visit goes to its own start page, so the page wanted is opened after it.
    await page.goto('./#/' + address.split('/')[0])
    await expect(page.locator('main h1').first()).toBeVisible()
    await page.goto('./#/' + address)
    await expect(page.locator('main h1').first()).toBeVisible()
    expect(await touching(page)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    await page.screenshot({ path: 'test-results/space-' + address.replace('/', '-') + '.png' })
  })
}
