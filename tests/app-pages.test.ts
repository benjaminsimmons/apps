import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { appStartPage } from '../scripts/app-pages.ts'

const START = readFileSync('index.html', 'utf8').replace('</head>', '<link rel="manifest" href="./manifest.webmanifest"></head>')

describe('app-pages', () => {
  it("an app's start page has its own name, icon and install file, and finds every file one folder up", () => {
    const page = appStartPage(START, 'menu', { name: 'Menu planner (test)', description: 'Meals.' })
    for (const part of ['href="../manifest-menu.webmanifest"', 'href="../icons/menu-180.png"', 'content="Menu planner (test)"', 'content="Meals."', '<title>Menu planner (test)</title>', 'src="../src/main.tsx"', 'href="../icon.svg"'])
      expect(page).toContain(part)
    expect(page).not.toContain('"./')
  })
  it('a start page it does not know stops the build', () => {
    expect(() => appStartPage('<html></html>', 'menu', { name: 'Menu planner', description: '' })).toThrow('no place for')
  })
})
