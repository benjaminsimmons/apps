// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TaskScreenshots } from '../src/planner/TaskScreenshots.tsx'
import { sampleTask } from './planner-fixtures.ts'

// "Planner: show Claude's screenshots on a task": thumbnails in Task details that open full size.
const PNG = 'data:image/png;base64,'
const at = new Date(2027, 2, 5, 9, 7).toISOString()
const before = { id: 'i1', kind: 'image' as const, data: PNG + 'AAAA', caption: 'Before', at }
const after = { id: 'i2', kind: 'image' as const, data: PNG + 'BBBB', caption: '', at: new Date(2027, 2, 6, 9, 7).toISOString() }
const task = sampleTask('t', 'shop', { title: 'Fix the menu', attachments: [before, after] })

describe('TaskScreenshots', () => {
  it('thumbnails: each image shows as a thumbnail button with its caption and time, oldest first', () => {
    const { container } = render(<TaskScreenshots task={task} />)
    const section = screen.getByRole('region', { name: 'Screenshots' })
    expect(section.className).toBe('task-images')
    expect(screen.getByRole('heading', { name: 'Screenshots' })).toBeTruthy()
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Show full size: Before', 'Show full size: Screenshot 2'])
    expect(Array.from(container.querySelectorAll('button.task-image img')).map((i) => [i.getAttribute('src'), i.getAttribute('alt')])).toEqual([[PNG + 'AAAA', ''], [PNG + 'BBBB', '']])
    expect(screen.getByText('Before')).toBeTruthy()
    expect(screen.getByText('Fri 5 Mar 2027, 09:07')).toBeTruthy()
    expect(screen.getByText('Sat 6 Mar 2027, 09:07')).toBeTruthy()
  })

  it('full-size: pressing a thumbnail opens the image full size, and Close or Escape shuts it', () => {
    const outer = vi.fn()
    render(<div onKeyDown={outer}><TaskScreenshots task={task} /></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Show full size: Before' }))
    const full = screen.getByRole('dialog', { name: 'Before' })
    expect(full.className).toBe('image-full')
    expect(full.querySelector('img')?.getAttribute('src')).toBe(PNG + 'AAAA')
    expect(full.querySelector('img')?.getAttribute('alt')).toBe('Before')
    // Focus moves into the full view, so Escape reaches it and not Task details behind it.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close the image' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close the image' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show full size: Screenshot 2' }))
    expect(screen.getByRole('dialog', { name: 'Screenshot 2' }).querySelector('img')?.getAttribute('alt')).toBe('Screenshot 2')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(outer).not.toHaveBeenCalled()
  })

  it('remove: with onRemove, each image has Remove, which asks first; Keep it leaves the image, Yes, remove it removes that one', () => {
    const onRemove = vi.fn(() => true)
    render(<TaskScreenshots task={task} onRemove={onRemove} />)
    expect(screen.getAllByRole('button', { name: /^Remove: / }).map((b) => [b.getAttribute('aria-label'), b.textContent])).toEqual([['Remove: Before', 'Remove'], ['Remove: Screenshot 2', 'Remove']])
    fireEvent.click(screen.getByRole('button', { name: 'Remove: Screenshot 2' }))
    const ask = screen.getByRole('group', { name: 'Remove Screenshot 2?' })
    expect(ask.textContent).toContain('Remove this image from the task? This cannot be undone.')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByRole('button', { name: 'Remove: Screenshot 2' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(onRemove).not.toHaveBeenCalled()
    expect(screen.queryByRole('group')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove: Screenshot 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove it' }))
    expect(onRemove).toHaveBeenCalledWith('i2')
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('remove-refused: when the removal cannot be saved the question stays, so the page can say why', () => {
    render(<TaskScreenshots task={task} onRemove={() => false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove: Before' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, remove it' }))
    expect(screen.getByRole('group', { name: 'Remove Before?' })).toBeTruthy()
  })

  it('no-remove: without onRemove there is no Remove', () => {
    render(<TaskScreenshots task={task} />)
    expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull()
  })

  it('none: a task with no images shows nothing', () => {
    const { container } = render(<TaskScreenshots task={sampleTask('t', 'shop')} />)
    expect(container.innerHTML).toBe('')
  })
})
