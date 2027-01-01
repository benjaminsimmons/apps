/** Does what a training video's script says, on the real app. The browser tests use it with no camera, so a button that is
 * renamed or moved fails there, naming the script's line ("Menu planner: a YouTube training video that is easy to rebuild
 * with each release"); scripts/training_video.ts films it. */
import { readFileSync } from 'node:fs'
import type { FrameLocator, Locator, Page } from '@playwright/test'
import { withMeals } from './meals.ts'
import type { Script, Step } from './script.ts'
import { HEIGHT, stageHtml, STRIP, WIDTH } from './stage.ts'

export interface Camera {
  /** Films what is on the page now, shown for this many milliseconds. */
  hold(ms: number): Promise<void>
  /** Starts saying this, once what was being said has finished. */
  say(text: string): Promise<void>
  /** Waits for what is being said to finish. */
  finish(): Promise<void>
  chapter(name: string): void
}
export const NO_CAMERA: Camera = { hold: () => Promise.resolve(), say: () => Promise.resolve(), finish: () => Promise.resolve(), chapter: () => undefined }

const TICK = 40   // milliseconds a moving frame is shown for: 25 a second
const KEY = 55    // and a typed letter
const SAVED = 'menu.json'
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export class Player {
  private at = { x: WIDTH / 2, y: HEIGHT / 2 }
  private readonly app: FrameLocator
  private readonly page: Page
  private readonly site: string
  private readonly folder: string
  private readonly camera: Camera
  constructor(page: Page, site: string, folder: string, camera: Camera) {
    this.page = page
    this.site = site
    this.folder = folder
    this.camera = camera
    this.app = page.frameLocator('iframe')
  }

  /** Plays the whole script. */
  async play(script: Script): Promise<void> {
    await this.page.setViewportSize({ width: WIDTH, height: HEIGHT })
    await this.page.clock.setFixedTime(script.date)
    await this.page.route(this.site + 'training-video-stage', (r) => r.fulfill({ contentType: 'text/html', body: stageHtml(this.site + 'menu/') }))
    await this.page.goto(this.site + 'training-video-stage')
    for (const step of script.steps) {
      try { await this.step(step, script.date) } catch (e) {
        throw new Error(`Line ${String(step.line)} of the script (${step.do}${'text' in step ? ': ' + step.text : ''}) did not work: ${e instanceof Error ? e.message : String(e)}`, { cause: e })
      }
    }
    await this.camera.finish()
  }

  private async step(step: Step, now: Date): Promise<void> {
    if (step.do !== 'say' && step.do !== 'wait' && step.do !== 'chapter') await this.set('card', null)
    switch (step.do) {
      case 'chapter': await this.camera.finish(); this.camera.chapter(step.text); await this.set('chapter', step.text); return
      case 'say': await this.camera.say(step.text); await this.set('caption', step.text); await this.camera.hold(500); return
      case 'card': await this.camera.finish(); await this.set('caption', ''); await this.set('ring', null); await this.set('card', [step.text, step.value]); await this.camera.hold(900); return
      case 'wait': await this.camera.hold(step.seconds * 1000); return
      case 'open': await this.open(step.text); return
      case 'meals': await this.meals(step.text, now); return
      case 'show': {
        const box = await this.reach(this.words(step.text))
        await this.set('ring', box)
        await this.camera.hold(1500)
        return
      }
      case 'press': await this.press(this.control(step.text)); return
      case 'tick': await this.press(this.app.getByRole('checkbox', { name: this.name(step.text), exact: true })); return
      case 'type': {
        const box = this.app.getByLabel(step.text, { exact: true })
        await this.press(box)
        await box.fill('')
        for (const letter of step.value) { await box.pressSequentially(letter); await this.camera.hold(KEY) }
        await this.camera.hold(250)
        return
      }
      case 'choose': {
        const box = this.app.getByLabel(step.text, { exact: true })
        await this.reach(box)
        await box.selectOption({ label: step.value })
        await this.camera.hold(600)
      }
    }
  }

  private name(text: string): string | RegExp {
    return text.endsWith('...') ? new RegExp('^' + escaped(text.slice(0, -3))) : text
  }

  /** What a person would press: a button, tab or link with that name, or the line that opens a section. */
  private control(text: string): Locator {
    const name = this.name(text)
    const exact = typeof name === 'string'
    return this.app.getByRole('button', { name, exact }).or(this.app.getByRole('tab', { name, exact })).or(this.app.getByRole('link', { name, exact }))
      .or(this.app.locator('summary').filter({ hasText: typeof name === 'string' ? new RegExp('^' + escaped(name)) : name }))
  }

  private words(text: string): Locator {
    return this.control(text).or(this.app.locator('main').getByText(this.name(text), { exact: true }))
  }

  private async open(page: string): Promise<void> {
    await this.set('ring', null)
    await this.app.locator('body').evaluate((_, hash) => { window.location.hash = hash; window.scrollTo(0, 0) }, '#/' + page)
    await this.app.locator('main h1').first().waitFor()
    await this.camera.hold(900)
  }

  private async meals(file: string, now: Date): Promise<void> {
    const key = await this.app.locator('body').evaluate((_, name) => Object.keys(localStorage).find((k) => k.endsWith(':' + name)) ?? 'apps:' + name, SAVED)
    const saved = await this.app.locator('body').evaluate((_, k) => localStorage.getItem(k), key)
    await this.app.locator('body').evaluate((_, [k, v]) => { localStorage.setItem(k, v); window.location.reload() }, [key, withMeals(saved, readFileSync(this.folder + '/' + file, 'utf8'), now)])
    await this.app.locator('main h1').first().waitFor()
  }

  /** Brings it into view and takes the pointer there; where it is on the page. */
  private async reach(found: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
    const target = found.filter({ visible: true }).first()
    await target.waitFor()
    const middle = async () => { const b = await target.boundingBox(); if (b === null) throw new Error('it is not on the screen'); return b }
    const far = (await middle()).y + (await middle()).height / 2 - (HEIGHT - STRIP) / 2
    if (Math.abs(far) > (HEIGHT - STRIP) * 0.36) {
      for (let i = 1, done = 0; i <= 14; i++) {
        const to = Math.round(far * ease(i / 14))
        await this.app.locator('body').evaluate((_, by) => { window.scrollBy(0, by) }, to - done)
        done = to
        await this.camera.hold(TICK)
      }
    }
    const box = await middle()
    const from = this.at
    const to = { x: box.x + Math.min(box.width / 2, 120), y: box.y + box.height / 2 }
    const moves = Math.max(8, Math.min(20, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 35)))
    for (let i = 1; i <= moves; i++) {
      this.at = { x: from.x + (to.x - from.x) * ease(i / moves), y: from.y + (to.y - from.y) * ease(i / moves) }
      await this.page.locator('#pointer').evaluate((el, p) => { (el as SVGElement).style.transform = `translate(${String(p.x)}px, ${String(p.y)}px)` }, this.at)
      await this.camera.hold(TICK)
    }
    return box
  }

  private async press(found: Locator): Promise<void> {
    await this.set('ring', null)
    await this.reach(found)
    await this.page.locator('#pointer').evaluate((el) => { el.classList.add('down') })
    await this.camera.hold(TICK * 3)
    await found.filter({ visible: true }).first().click()
    await this.page.locator('#pointer').evaluate((el) => { el.classList.remove('down') })
    await this.page.waitForTimeout(120)
    await this.camera.hold(500)
  }

  /** Changes one part of the stage: null hides it. */
  private async set(part: 'chapter' | 'caption', value: string): Promise<void>
  private async set(part: 'card', value: [string, string] | null): Promise<void>
  private async set(part: 'ring', value: { x: number; y: number; width: number; height: number } | null): Promise<void>
  private async set(part: string, value: unknown): Promise<void> {
    await this.page.evaluate(([name, v]) => {
      const el = document.getElementById(name as string)
      if (el === null) return
      const pointer = document.getElementById('pointer')
      if (name === 'ring') {
        const b = v as { x: number; y: number; width: number; height: number } | null
        el.style.display = b === null ? 'none' : 'block'
        if (b !== null) Object.assign(el.style, { left: `${String(b.x - 8)}px`, top: `${String(b.y - 8)}px`, width: `${String(b.width + 16)}px`, height: `${String(b.height + 16)}px` })
      } else if (name === 'card') {
        el.style.display = v === null ? 'none' : 'flex'
        if (pointer !== null) pointer.style.display = v === null ? 'block' : 'none'
        if (v !== null) [el.children[0].textContent, el.children[1].textContent] = v as [string, string]
      } else {
        el.textContent = v as string
        const onCard = document.querySelector('#card em')
        if (name === 'caption' && onCard !== null) onCard.textContent = v as string
      }
    }, [part, value])
  }
}

const ease = (t: number): number => t * t * (3 - 2 * t)
