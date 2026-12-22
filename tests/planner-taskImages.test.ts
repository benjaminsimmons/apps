import { describe, expect, it } from 'vitest'
import { IMAGE_LIMIT, addImage, cleanAttachments, isImageData, taskImages } from '../src/planner/taskImages.ts'
import { PlannerError } from '../src/planner/lists.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: show Claude's screenshots on a task". The images travel inside Claude's copy as data URLs of at most 80 KB.
const NOW = new Date('2027-03-05T10:00:00Z')
const PNG = 'data:image/png;base64,'
/** A data URL exactly `length` characters long. */
const ofLength = (length: number, start = PNG) => start + 'A'.repeat(length - start.length)

describe('task images ("Planner: show Claude\'s screenshots on a task")', () => {
  it('size-limit: an image data URL of up to 80 KB is taken, and one byte more is refused', () => {
    expect(IMAGE_LIMIT).toBe(80 * 1024)
    expect(isImageData(ofLength(IMAGE_LIMIT))).toBe(true)
    expect(isImageData(ofLength(IMAGE_LIMIT + 1))).toBe(false)
    const data = sampleData([sampleTask('a', 'shop')])
    expect(() => addImage(data, 'a', ofLength(IMAGE_LIMIT + 1), 'Before', NOW, () => 'i1')).toThrow(PlannerError)
    expect(() => addImage(data, 'a', ofLength(IMAGE_LIMIT + 1), 'Before', NOW, () => 'i1')).toThrow('The image is over 80 KB: make it smaller first.')
  })

  it('image-kinds: only PNG and JPEG data URLs in base64 are images', () => {
    expect(isImageData(PNG + 'iVBORw0KGgo=')).toBe(true)
    expect(isImageData('data:image/jpeg;base64,/9j/4AAQ')).toBe(true)
    expect(isImageData('data:image/gif;base64,R0lGOD')).toBe(false)
    expect(isImageData('data:text/html;base64,PGI+')).toBe(false)
    expect(isImageData(PNG + 'not base64!')).toBe(false)
    expect(isImageData('https://example.com/a.png')).toBe(false)
    expect(() => addImage(sampleData([sampleTask('a', 'shop')]), 'a', 'data:image/gif;base64,R0lGOD', '', NOW, () => 'i1')).toThrow('Only PNG and JPEG images can be attached.')
  })

  it('add-image: the image joins the task with its caption and time, after any it had, and the task is changed now', () => {
    const first = { id: 'i0', kind: 'image' as const, data: PNG + 'AAAA', caption: 'Before', at: '2027-03-01T00:00:00.000Z' }
    const data = sampleData([sampleTask('a', 'shop', { attachments: [first] }), sampleTask('b', 'shop')])
    const after = addImage(data, 'a', PNG + 'BBBB', '  After the fix  ', NOW, () => 'i1')
    expect(after.tasks[0].attachments).toEqual([first, { id: 'i1', kind: 'image', data: PNG + 'BBBB', caption: 'After the fix', at: NOW.toISOString() }])
    expect(after.tasks[0].updatedAt).toBe(NOW.toISOString())
    expect(after.tasks[1]).toBe(data.tasks[1])
  })

  it('caption-limit: a caption over 200 characters is refused', () => {
    const data = sampleData([sampleTask('a', 'shop')])
    expect(() => addImage(data, 'a', PNG + 'AAAA', 'x'.repeat(201), NOW, () => 'i1')).toThrow('A caption can be at most 200 characters.')
    expect(addImage(data, 'a', PNG + 'AAAA', 'x'.repeat(200), NOW, () => 'i1').tasks[0].attachments?.[0].caption).toHaveLength(200)
  })

  it('no-task: an image for a task that is not there changes nothing', () => {
    const data = sampleData([sampleTask('a', 'shop', { deleted: true })])
    expect(addImage(data, 'a', PNG + 'AAAA', '', NOW, () => 'i1')).toBe(data)
    expect(addImage(data, 'z', PNG + 'AAAA', '', NOW, () => 'i1')).toBe(data)
  })

  it('task-images: a task\'s images are its image attachments, oldest first; other kinds are left out', () => {
    const a = { id: 'i2', kind: 'image' as const, data: PNG + 'AAAA', caption: 'After', at: '2027-03-02T00:00:00.000Z' }
    const b = { id: 'i1', kind: 'image' as const, data: PNG + 'BBBB', caption: 'Before', at: '2027-03-01T00:00:00.000Z' }
    const other = { id: 'x', kind: 'video', at: '2027-03-01T00:00:00.000Z' } as unknown as typeof a
    expect(taskImages(sampleTask('t', 'shop', { attachments: [a, other, b] })).map((i) => i.id)).toEqual(['i1', 'i2'])
    expect(taskImages(sampleTask('t', 'shop'))).toEqual([])
  })

  it('clean: a file\'s attachments keep good images and kinds from later versions, and drop broken ones', () => {
    const good = { id: 'i1', kind: 'image', data: PNG + 'AAAA', caption: 'Before', at: '2027-03-01T00:00:00.000Z' }
    const later = { id: 'v1', kind: 'video', href: 'x' }
    expect(cleanAttachments([good, later, { ...good, id: 'i2', data: ofLength(IMAGE_LIMIT + 1) }, { ...good, id: 'i3', data: 'data:image/gif;base64,R0lGOD' },
      { ...good, id: 'i4', caption: 3 }, { ...good, id: 'i5', at: 'never' }, { kind: 'image' }, 'text', null])).toEqual([good, later])
    expect(cleanAttachments(undefined)).toBeUndefined()
    expect(cleanAttachments([])).toBeUndefined()
    expect(cleanAttachments('no')).toBeUndefined()
  })

})

describe('imageTime', () => {
  it('image-time: an image\'s time reads as its local day, year and time', async () => {
    const { imageTime } = await import('../src/planner/taskImages.ts')
    expect(imageTime(new Date(2027, 2, 5, 9, 7).toISOString())).toBe('Fri 5 Mar 2027, 09:07')
  })
})
