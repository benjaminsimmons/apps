import { test, expect, type Page } from '@playwright/test'

// Every tick box and choice button has its text to its right, on the same line
// ("On layout the checkbox have text to right not below", widened to every app).

const PHONE = { width: 390, height: 844 }
const COMPUTER = { width: 1280, height: 800 }

/** For each visible tick box or choice button: where its label's text starts, against the box. */
async function misplaced(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const bad: string[] = []
    for (const input of Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"], input[type="radio"]'))) {
      const box = input.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      const label = input.closest('label') ?? (input.id === '' ? null : document.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`))
      if (label === null) continue
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
      let text: Text | null = null
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if ((node.textContent ?? '').trim() !== '') { text = node; break }
      }
      if (text === null) continue
      const range = document.createRange()
      range.selectNodeContents(text)
      const first = range.getClientRects()[0]
      if (first === undefined) continue
      const sameLine = first.top < box.bottom && first.bottom > box.top
      if (!sameLine || first.left < box.right - 1) bad.push((text.textContent ?? '').trim().slice(0, 40))
    }
    return bad
  })
}

const pages: { name: string; url: string; loading: string; ready?: (page: Page) => Promise<void> }[] = [
  {
    name: 'Planner settings and layouts', url: './planner/#/planner/settings', loading: 'Loading your tasks…',
    ready: async (page) => {
      await page.getByLabel('New layout').fill('Checklist')
      await page.getByRole('button', { name: 'Add layout' }).click()
      await expect(page.getByRole('group', { name: 'Checklist' })).toBeVisible()
    },
  },
  { name: 'Menu planner Import and export', url: './menu/#/menu/transfer', loading: 'Loading your meals…' },
  { name: 'Trip planner Import and export', url: './trip/#/trip/transfer', loading: 'Loading your trips…' },
  { name: 'Exercise planner Import and export', url: './exercise/#/exercise/transfer', loading: 'Loading your exercise plans…' },
]

for (const size of [COMPUTER, PHONE]) {
  for (const p of pages) {
    test(`${p.name}: every tick box has its text to its right, ${size.width} wide`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto(p.url)
      await expect(page.getByText(p.loading)).toHaveCount(0)
      if (p.ready) await p.ready(page)
      expect(await page.locator('input[type="checkbox"]:visible').count()).toBeGreaterThan(0)
      expect(await misplaced(page)).toEqual([])
    })
  }
}
