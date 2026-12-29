// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DetailPanel, type DetailPanelProps } from '../src/planner/DetailPanel.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit": where Add image sits in Task details.
const before = { id: 'i1', kind: 'image' as const, data: 'data:image/png;base64,AAAA', caption: 'Before', at: '2027-03-05T09:07:00.000Z' }
const props = (extra: Partial<DetailPanelProps> = {}): DetailPanelProps => ({
  task: sampleTask('t', 'shop', { title: 'Fix the menu', attachments: [before] }), lists: sampleData().lists, plans: [],
  extras: false, onSave: vi.fn(() => true), onDelete: vi.fn(), onClose: vi.fn(), onReminderFile: vi.fn(), onReminderCalendar: vi.fn(), ...extra,
})
// The first bytes of a PNG: small enough to be kept as it is.
const PNG = new File([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], 'menu.png', { type: 'image/png' })

describe('DetailPanel add image', () => {
  it('add-image: with onAddImage, Add image comes straight after the screenshots, and an added image goes to it', async () => {
    const onAddImage = vi.fn(() => true)
    const { container } = render(<DetailPanel {...props({ onAddImage })} />)
    const input = screen.getByLabelText('Add image')
    expect(input.closest('aside.detail')).toBe(container.querySelector('aside.detail'))
    const shots = screen.getByRole('region', { name: 'Screenshots' })
    expect(shots.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(shots.nextElementSibling?.className).toBe('add-image')
    await userEvent.upload(input, PNG)
    await userEvent.type(await screen.findByLabelText('Caption (optional)'), 'Menu before')
    await userEvent.click(screen.getByRole('button', { name: 'Add to task' }))
    expect(onAddImage).toHaveBeenCalledWith('data:image/png;base64,iVBORw==', 'Menu before')
  })

  it('add-image: Escape in the caption box cancels the image and leaves Task details open', async () => {
    const onClose = vi.fn()
    const onAddImage = vi.fn(() => true)
    render(<DetailPanel {...props({ onAddImage, onClose })} />)
    await userEvent.upload(screen.getByLabelText('Add image'), PNG)
    fireEvent.keyDown(await screen.findByLabelText('Caption (optional)'), { key: 'Escape' })
    expect(screen.queryByRole('form', { name: 'New image' })).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
    expect(onAddImage).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Task details' })).toBeTruthy()
  })

  it('add-image: without onAddImage there is no Add image', () => {
    render(<DetailPanel {...props()} />)
    expect(screen.queryByLabelText('Add image')).toBeNull()
    expect(screen.getByRole('region', { name: 'Screenshots' })).toBeTruthy()
  })

  it('remove-image: onRemoveImage goes to the screenshots, so Remove, then Yes, remove it, calls it with the image id, and Task details stays open', async () => {
    const onRemoveImage = vi.fn(() => true)
    const onClose = vi.fn()
    render(<DetailPanel {...props({ onRemoveImage, onClose })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove: Before' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, remove it' }))
    expect(onRemoveImage).toHaveBeenCalledWith('i1')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('remove-image: without onRemoveImage there is no Remove', () => {
    render(<DetailPanel {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove: Before' })).toBeNull()
  })
})
