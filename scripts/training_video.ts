/** Makes a training video from its script, with one command ("Menu planner: a YouTube training video that is easy to
 * rebuild with each release"):
 *
 *   npm run build && npm run training-video -- menu-planner [--voice Karen]
 *
 * It follows e2e/training-video/<name>.txt on the app in dist/, and puts in training-videos/ (which git ignores) the video,
 * its captions (.srt), a picture for its thumbnail, and the title, description and chapters to paste into YouTube. The voice
 * is the Mac's own. Nothing is uploaded. */
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs, promisify } from 'node:util'
import { chromium, type Page } from '@playwright/test'
import { preview } from 'vite'
import { Player, type Camera } from '../e2e/training-video/player.ts'
import { parseScript } from '../e2e/training-video/script.ts'

const SCRIPTS = 'e2e/training-video'
const OUT = 'training-videos'
const RATE = 44100
const PAUSE = 450   // milliseconds of quiet after each sentence
const SHORTEST_CHAPTER = 10_000   // YouTube's rule
const SHARPNESS = 1.5   // 1280 by 720 filmed as 1920 by 1080

/** `83.4` seconds as `00:01:23,400`, and for YouTube's chapters as `1:23`. */
const captionTime = (ms: number) => new Date(ms).toISOString().slice(11, 23).replace('.', ',')
const chapterTime = (ms: number) => `${String(Math.floor(ms / 60000))}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

/** The sound in a WAV file, without its header. */
function sound(file: string): Buffer {
  const wav = readFileSync(file)
  let at = 12
  while (wav.toString('latin1', at, at + 4) !== 'data') at += 8 + wav.readUInt32LE(at + 4)
  return wav.subarray(at + 8, at + 8 + wav.readUInt32LE(at + 4))
}

function wavFile(data: Buffer): Buffer {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28)
  head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

/** Films by the script's own clock, not the real one, so a slow computer never makes a jerky video. */
class Film implements Camera {
  now = 0
  readonly frames: string[] = []
  readonly said: { from: number; to: number; text: string; file: string }[] = []
  readonly chapters: { at: number; name: string }[] = []
  private readonly page: Page
  private readonly folder: string
  private readonly voices: Map<string, string>
  constructor(page: Page, folder: string, voices: Map<string, string>) { this.page = page; this.folder = folder; this.voices = voices }

  async hold(ms: number): Promise<void> {
    const name = `${String(this.frames.length).padStart(5, '0')}.jpg`
    await this.page.screenshot({ path: join(this.folder, name), type: 'jpeg', quality: 92 })
    this.frames.push(`${String(Math.round(this.now))} ${name}`)
    this.now += ms
  }
  async say(text: string): Promise<void> {
    await this.finish()
    const file = this.voices.get(text) ?? ''
    this.said.push({ from: this.now, to: this.now + sound(file).length / 2 / RATE * 1000, text, file })
  }
  async finish(): Promise<void> {
    const end = (this.said.at(-1)?.to ?? 0) + PAUSE
    if (this.said.length > 0 && end > this.now) await this.hold(end - this.now)
  }
  chapter(name: string): void { this.chapters.push({ at: this.now, name }) }

  narration(): Buffer {
    const all = Buffer.alloc(Math.ceil(this.now / 1000 * RATE) * 2)
    for (const s of this.said) sound(s.file).copy(all, Math.round(s.from / 1000 * RATE) * 2)
    return all
  }
}

async function main(): Promise<void> {
  const { positionals: [name = 'menu-planner'], values } = parseArgs({ allowPositionals: true, options: { voice: { type: 'string', default: 'Karen' } } })
  const script = parseScript(readFileSync(`${SCRIPTS}/${name}.txt`, 'utf8'))
  const work = mkdtempSync(join(tmpdir(), 'training-video-'))
  mkdirSync(OUT, { recursive: true })
  const voices = new Map(script.steps.flatMap((s, i) => (s.do === 'say' ? [[s.text, join(work, `say-${String(i)}.wav`)] as const] : [])))
  await Promise.all([...voices].map(([text, file]) => promisify(execFile)('say', ['-v', values.voice, '-o', file, '--file-format=WAVE', `--data-format=LEI16@${String(RATE)}`, text])))

  const site = await preview({ preview: { port: 4390 } })
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ deviceScaleFactor: SHARPNESS, reducedMotion: 'reduce', serviceWorkers: 'block' })
    page.setDefaultTimeout(8000)
    const film = new Film(page, work, voices)
    await new Player(page, site.resolvedUrls?.local[0] ?? '', SCRIPTS, film).play(script)
    writeFileSync(join(work, 'frames.txt'), [...film.frames, `${String(Math.round(film.now))} ${film.frames.at(-1)?.split(' ')[1] ?? ''}`].join('\n') + '\n')
    writeFileSync(join(work, 'narration.wav'), wavFile(film.narration()))
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '128000', join(work, 'narration.wav'), join(work, 'narration.m4a')])
    execFileSync('swift', ['scripts/training_video.swift', work, `${OUT}/${name}.mp4`], { stdio: 'inherit' })
    writeFileSync(`${OUT}/${name}.srt`, film.said.map((s, i) => `${String(i + 1)}\n${captionTime(s.from)} --> ${captionTime(s.to)}\n${s.text}\n`).join('\n'))
    writeFileSync(`${OUT}/${name}-youtube.txt`, `${script.title}\n\n${film.said.slice(0, 2).map((s) => s.text).join(' ')}\n\n${['0:00 Welcome', ...film.chapters.map((c) => `${chapterTime(c.at)} ${c.name}`)].join('\n')}\n`)
    writeFileSync(`${OUT}/${name}-thumbnail.jpg`, readFileSync(join(work, film.frames[0].split(' ')[1])))
    const starts = [0, ...film.chapters.map((c) => c.at), film.now]
    const short = ['Welcome', ...film.chapters.map((c) => c.name)].filter((_, i) => starts[i + 1] - starts[i] < SHORTEST_CHAPTER)
    if (short.length > 0) console.log(`YouTube shows no chapters while one is under ten seconds: ${short.join(', ')}`)
    console.log(`${OUT}/${name}.mp4: ${chapterTime(film.now)} long, ${String(film.frames.length)} pictures`)
  } finally {
    await browser.close()
    await site.close()
    rmSync(work, { recursive: true, force: true })
  }
}

await main()
