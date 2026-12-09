// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { downloadText } from '../src/shared/download.ts'

function setup() {
  const blobs: Blob[] = []
  const create = vi.fn((b: Blob) => {
    blobs.push(b)
    return 'blob:fake-1'
  })
  const revoke = vi.fn()
  Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
  const clicked: HTMLAnchorElement[] = []
  const spy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push(this)
  })
  return { blobs, create, revoke, clicked, spy }
}

describe('download', () => {
  it('blob', async () => {
    const s = setup()
    downloadText(document, 'a.json', '{"a":1}', 'application/json')
    expect(s.blobs).toHaveLength(1)
    expect(s.blobs[0].type).toBe('application/json')
    expect(await s.blobs[0].text()).toBe('{"a":1}')
    s.spy.mockRestore()
  })
  it('link', () => {
    const s = setup()
    downloadText(document, 'tasks.csv', 'a,b', 'text/csv')
    expect(s.clicked).toHaveLength(1)
    expect(s.clicked[0].getAttribute('href')).toBe('blob:fake-1')
    expect(s.clicked[0].getAttribute('download')).toBe('tasks.csv')
    expect(document.body.querySelector('a')).toBeNull()
    s.spy.mockRestore()
  })
  it('revoke', () => {
    const s = setup()
    downloadText(document, 'a.txt', 'x', 'text/plain')
    expect(s.revoke).toHaveBeenCalledWith('blob:fake-1')
    s.spy.mockRestore()
  })
})
