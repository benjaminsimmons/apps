// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { GEMINI_FILE_BYTES, dataUrlFile, filesForGemini, geminiType } from '../src/shared/geminiFiles.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
describe('gemini files', () => {
  it('type: a readable type is kept, an empty or unknown one is taken from the name, anything else is null', () => {
    expect(geminiType('shot.png', 'image/png')).toBe('image/png')
    expect(geminiType('page.html', 'Text/HTML; charset=utf-8')).toBe('text/html')
    expect(geminiType('Shot.PNG', '')).toBe('image/png')
    expect(geminiType('photo.jpeg', 'application/octet-stream')).toBe('image/jpeg')
    expect(geminiType('photo.jpg', '')).toBe('image/jpeg')
    expect(geminiType('brief.md', '')).toBe('text/markdown')
    expect(geminiType('brief.pdf', '')).toBe('application/pdf')
    expect(geminiType('build.zip', 'application/zip')).toBeNull()
    expect(geminiType('shot.png', 'application/zip')).toBeNull()
    expect(geminiType('README', '')).toBeNull()
  })
  it('data-url: a task image\'s data address becomes a file Gemini reads', () => {
    expect(dataUrlFile('data:image/png;base64,iVBOR')).toEqual({ mimeType: 'image/png', data: 'iVBOR' })
    expect(dataUrlFile('data:image/jpeg;base64,/9j/4A')).toEqual({ mimeType: 'image/jpeg', data: '/9j/4A' })
    expect(dataUrlFile('https://example.com/a.png')).toBeNull()
    expect(dataUrlFile('data:application/zip;base64,UEsD')).toBeNull()
    expect(dataUrlFile('data:image/png,iVBOR')).toBeNull()
  })
  it('read: each readable file is sent as base64, in order, with its type', async () => {
    const got = await filesForGemini([
      { name: 'notes.txt', blob: new Blob(['hi'], { type: 'text/plain' }) },
      { name: 'brief.pdf', blob: new Blob(['abc'], { type: '' }) },
    ])
    expect(got).toEqual({ files: [{ mimeType: 'text/plain', data: 'aGk=' }, { mimeType: 'application/pdf', data: 'YWJj' }], sent: ['notes.txt', 'brief.pdf'], skipped: [] })
  })
  it('skip: a type Gemini cannot read, or a file that would pass the size limit, is left out; later smaller files still go', async () => {
    const got = await filesForGemini([
      { name: 'a.txt', blob: new Blob(['abc'], { type: 'text/plain' }) },
      { name: 'build.zip', blob: new Blob(['zz'], { type: 'application/zip' }) },
      { name: 'big.png', blob: new Blob([new Uint8Array(GEMINI_FILE_BYTES - 2)], { type: 'image/png' }) },
      { name: 'b.txt', blob: new Blob(['hi'], { type: 'text/plain' }) },
    ])
    expect(got.sent).toEqual(['a.txt', 'b.txt'])
    expect(got.skipped).toEqual(['build.zip', 'big.png'])
    expect(got.files.map((f) => f.data)).toEqual(['YWJj', 'aGk='])
    expect(GEMINI_FILE_BYTES).toBe(14 * 1024 * 1024)
  })
})
