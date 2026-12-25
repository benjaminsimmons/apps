// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { checkReadiness } from '../src/planner/checkReadiness.ts'
import { readinessPrompt } from '../src/planner/readiness.ts'
import type { AttachmentStore } from '../src/shared/attachments.ts'
import type { GeminiFile } from '../src/shared/gemini.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
const image = (data: string, caption: string) => ({ id: 'i' + caption, kind: 'image' as const, data, caption, at: '2027-03-01T00:00:00.000Z' })
const clear = sampleTask('a', 'tasks', {
  title: 'Sprint planning mode for iphone',
  notes: 'Plan a sprint with taps on a phone, because dragging does not work there.',
  doneWhen: 'A sprint can be planned on an iPhone without dragging.',
  attachments: [image('data:image/png;base64,iVBOR', ' Wireframe '), image('data:image/gif;base64,R0lG', '')],
})
const vague = sampleTask('b', 'tasks', { title: 'Sprint planning mode for iphone' })
const data = sampleData([clear, vague])

function asker(answer: string) {
  const asked: { prompt: string; files: GeminiFile[] }[] = []
  return { asked, ask: (prompt: string, files: GeminiFile[]) => { asked.push({ prompt, files }); return Promise.resolve(answer) } }
}

/** A made-up attachment folder holding `files`; `reads` records each file read. */
function store(files: Record<string, Blob>, reads: string[] = [], canRead = true): AttachmentStore {
  const base: AttachmentStore = {
    label: 'Google Drive',
    list: () => Promise.resolve({ ref: 'r', href: 'r', files: Object.keys(files).map((name) => ({ name, href: 'https://drive.google.com/file/d/' + name + '/view' })) }),
    add: () => Promise.reject(new Error('not used')),
  }
  return canRead ? { ...base, read: (_key, file) => { reads.push(file.name); return Promise.resolve(files[file.name]) } } : base
}

describe('planner checkReadiness', () => {
  it('prompt: the task\'s details and its attachments go to Gemini, and a clear task comes back ready', async () => {
    const reads: string[] = []
    const folder = store({ 'brief.pdf': new Blob(['hi'], { type: 'application/pdf' }), 'build.zip': new Blob(['zz'], { type: 'application/zip' }) }, reads)
    const g = asker('READY')
    expect(await checkReadiness(clear, data, folder, { id: 'a', title: clear.title }, g.ask)).toEqual({ ready: true })
    expect(g.asked).toHaveLength(1)
    const { prompt, files } = g.asked[0]
    expect(prompt).toBe(readinessPrompt(clear, data, ['Wireframe', 'brief.pdf'], ['Image 2', 'build.zip']))
    expect(prompt).toContain('Task: Sprint planning mode for iphone')
    expect(prompt).toContain('Notes: Plan a sprint with taps on a phone, because dragging does not work there.')
    expect(prompt).toContain('Done when: A sprint can be planned on an iPhone without dragging.')
    expect(files).toEqual([{ mimeType: 'image/png', data: 'iVBOR' }, { mimeType: 'application/pdf', data: 'aGk=' }])
    expect(reads).toEqual(['brief.pdf'])
  })
  it('prompt: a vague task comes back with Gemini\'s questions', async () => {
    const g = asker('- What should the phone page show?\n- How will you know it works?')
    expect(await checkReadiness(vague, data, null, { id: 'b', title: vague.title }, g.ask))
      .toEqual({ ready: false, questions: ['What should the phone page show?', 'How will you know it works?'] })
    expect(g.asked[0]).toEqual({ prompt: readinessPrompt(vague, data, [], []), files: [] })
  })
  it('folder: a store that cannot read files back leaves them all out by name; a big file is read and left out', async () => {
    const g = asker('READY')
    await checkReadiness(vague, data, store({ 'shot.png': new Blob(['x'], { type: 'image/png' }) }, [], false), { id: 'b', title: vague.title }, g.ask)
    expect(g.asked[0]).toEqual({ prompt: readinessPrompt(vague, data, [], ['shot.png']), files: [] })
    const big = asker('READY')
    await checkReadiness(vague, data, store({ 'huge.png': new Blob([new Uint8Array(15 * 1024 * 1024)], { type: 'image/png' }) }), { id: 'b', title: vague.title }, big.ask)
    expect(big.asked[0]).toEqual({ prompt: readinessPrompt(vague, data, [], ['huge.png']), files: [] })
  })
  it('errors: a store failure passes through and Gemini is not asked; so does Gemini\'s', async () => {
    const g = asker('READY')
    const closed: AttachmentStore = { label: 'your folder', list: () => Promise.reject(new Error('Press "Open the folder" at the top of the page, then attach the files again.')), add: () => Promise.reject(new Error('not used')) }
    await expect(checkReadiness(vague, data, closed, { id: 'b', title: vague.title }, g.ask)).rejects.toThrow('Press "Open the folder"')
    expect(g.asked).toHaveLength(0)
    await expect(checkReadiness(vague, data, null, { id: 'b', title: vague.title }, () => Promise.reject(new Error('Gemini gave no answer.')))).rejects.toThrow('Gemini gave no answer.')
  })
})
