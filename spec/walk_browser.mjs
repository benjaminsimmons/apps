// A real browser for spec/walk_through.py: one JSON command per line in, one JSON answer per line out. It opens only the
// preview it is given: every other address is blocked, so a walk never reaches Google or anyone's data.
// Run from a checkout: node spec/walk_browser.mjs http://localhost:4300/
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import readline from 'node:readline'

const { chromium } = createRequire(process.cwd() + '/package.json')('playwright')
const base = process.argv[2]
const MOST = 14000 // characters of the page's outline sent to the model
const PICTURE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')

const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
await context.route((url) => !url.href.startsWith(base) && !['data:', 'blob:'].includes(url.protocol), (route) => route.abort())
await context.addInitScript((data) => {
  for (const prefix of ['apps:', 'apps-test:']) if (localStorage.getItem(prefix + 'planner.json') === null) localStorage.setItem(prefix + 'planner.json', data)
}, readFileSync(new URL('./walk_sample.json', import.meta.url), 'utf8'))
const page = await context.newPage()
page.on('dialog', (dialog) => dialog.accept())

const at = (ref) => page.locator('aria-ref=' + ref)
const WAYS = {
  goto: (a) => { const to = new URL(a.value, base).href; if (!to.startsWith(base)) throw new Error('only this site can be opened'); return page.goto(to) },
  reload: () => page.reload(),
  back: () => page.goBack(),
  click: (a) => at(a.ref).click(),
  fill: (a) => at(a.ref).fill(a.value),
  select: (a) => at(a.ref).selectOption({ label: a.value }),
  press: (a) => (a.ref ? at(a.ref).press(a.value) : page.keyboard.press(a.value)),
  upload: (a) => at(a.ref).setInputFiles({ name: 'picture.png', mimeType: 'image/png', buffer: PICTURE }),
}

async function answer(command) {
  page.setDefaultTimeout(5000)
  if (command.act !== undefined) {
    const way = WAYS[command.act.do]
    if (way === undefined) throw new Error('unknown action ' + command.act.do)
    await way(command.act)
    await page.waitForTimeout(400)
    return {}
  }
  const outline = await page.ariaSnapshot({ mode: 'ai' })
  await page.screenshot({ path: command.look, type: 'jpeg', quality: 60 })
  return { url: page.url(), outline: outline.length > MOST ? outline.slice(0, MOST) + '\n(cut short)' : outline }
}

for await (const line of readline.createInterface({ input: process.stdin })) {
  let said
  try { said = await answer(JSON.parse(line)) } catch (err) { said = { error: String(err.message ?? err).split('\n')[0].slice(0, 300) } }
  process.stdout.write(JSON.stringify(said) + '\n')
}
await browser.close()
