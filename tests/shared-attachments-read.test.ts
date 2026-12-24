import { describe, expect, it } from 'vitest'
import { driveAttachments, driveFileId, type UploadFetch, type UploadReply } from '../src/shared/attachments.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
const key = { id: 'a1', title: 'Gate' }
const token = () => Promise.resolve('tok')

/** A made-up Drive that answers every request with `status`, and with a PNG's contents unless `withBlob` is false. */
function fakeFetch(status: number, withBlob = true) {
  const calls: { url: string; auth: string }[] = []
  const fetchFn: UploadFetch = (url, init = {}) => {
    calls.push({ url, auth: init.headers?.Authorization ?? '' })
    const reply: UploadReply = {
      ok: status < 400, status, json: () => Promise.resolve({}), headers: { get: () => null },
      ...(withBlob && { blob: () => Promise.resolve(new Blob(['png'], { type: 'image/png' })) }),
    }
    return Promise.resolve(reply)
  }
  return { fetchFn, calls }
}

describe('attachments read', () => {
  it('drive-file-id: the id in a Drive file link, or null', () => {
    expect(driveFileId('https://drive.google.com/file/d/f1_x-9/view?usp=drivesdk')).toBe('f1_x-9')
    expect(driveFileId('https://drive.google.com/file/d/f2/view')).toBe('f2')
    expect(driveFileId('https://drive.google.com/drive/folders/d1')).toBeNull()
    expect(driveFileId('blob:abc')).toBeNull()
  })
  it('drive-read: a file is fetched by its id with the sign-in, and its contents given', async () => {
    const f = fakeFetch(200)
    const blob = await driveAttachments(f.fetchFn, token, 'Planner', '').read?.(key, { name: 'shot.png', href: 'https://drive.google.com/file/d/f1/view?usp=drivesdk' })
    expect(f.calls).toEqual([{ url: 'https://www.googleapis.com/drive/v3/files/f1?alt=media', auth: 'Bearer tok' }])
    expect(blob?.type).toBe('image/png')
    expect(blob?.size).toBe(3)
  })
  it('drive-read: no file id, or a reply with no contents, says the file was not sent; a lapsed sign-in says so', async () => {
    const f = fakeFetch(200)
    await expect(driveAttachments(f.fetchFn, token, 'Planner', '').read?.(key, { name: 'notes.txt', href: 'https://example.com/notes.txt' }))
      .rejects.toThrow('Google Drive did not send notes.txt.')
    expect(f.calls).toHaveLength(0)
    const file = { name: 'a.png', href: 'https://drive.google.com/file/d/f1/view' }
    await expect(driveAttachments(fakeFetch(200, false).fetchFn, token, 'Planner', '').read?.(key, file)).rejects.toThrow('Google Drive did not send a.png.')
    await expect(driveAttachments(fakeFetch(401).fetchFn, token, 'Planner', '').read?.(key, file))
      .rejects.toThrow('Your Google Drive sign-in has run out. Sign in again to attach files.')
  })
})
