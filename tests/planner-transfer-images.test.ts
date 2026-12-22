import { describe, expect, it } from 'vitest'
import { addImage } from '../src/planner/taskImages.ts'
import { exportJson, mergeData, parseJson } from '../src/planner/transfer.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: show Claude's screenshots on a task".
const NOW = new Date('2027-03-05T10:00:00Z')
const PNG = 'data:image/png;base64,'

describe('images in the Planner file', () => {
  it('file-round-trip: images survive saving and opening the file; an older file without them opens as before', () => {
    const data = addImage(sampleData([sampleTask('a', 'shop')]), 'a', PNG + 'AAAA', 'Before', NOW, () => 'i1')
    expect(parseJson(exportJson(data)).tasks[0].attachments).toEqual(data.tasks[0].attachments)
    const older = parseJson(exportJson(sampleData([sampleTask('a', 'shop')])))
    expect('attachments' in older.tasks[0]).toBe(false)
  })

  it('merge: the newer copy of a task brings its images, as any other task change', () => {
    const base = sampleData([sampleTask('a', 'shop')])
    const claude = addImage(base, 'a', PNG + 'AAAA', 'After', NOW, () => 'i1')
    expect(mergeData(base, claude).tasks[0].attachments?.map((i) => i.caption)).toEqual(['After'])
    expect(mergeData(claude, base).tasks[0].attachments?.map((i) => i.caption)).toEqual(['After'])
  })

  it('opening: broken images are dropped when a file opens, and a task left with none has no attachments', () => {
    const file = JSON.parse(exportJson(sampleData([sampleTask('a', 'shop'), sampleTask('b', 'shop')])))
    const good = { id: 'i1', kind: 'image', data: PNG + 'AAAA', caption: 'Before', at: NOW.toISOString() }
    file.tasks[0].attachments = [good, { ...good, id: 'i2', data: 'data:text/html;base64,PGI+' }]
    file.tasks[1].attachments = [{ ...good, caption: null }]
    const opened = parseJson(JSON.stringify(file))
    expect(opened.tasks[0].attachments).toEqual([good])
    expect('attachments' in opened.tasks[1]).toBe(false)
  })
})
