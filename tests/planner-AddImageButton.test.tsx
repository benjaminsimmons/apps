// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddImageButton } from '../src/planner/AddImageButton.tsx'
import { addImage, IMAGE_LIMIT } from '../src/planner/taskImages.ts'
import { readImageFile } from '../src/shared/imageFile.ts'
import type { Picture } from '../src/shared/imageFit.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Planner: an Add image button in Task details that shrinks the image to fit".
const PNG = new File([Uint8Array.from([0x89, 0x50, 0x4e, 0x47])], 'menu.png', { type: 'image/png' })
const SMALL = 'data:image/png;base64,iVBORw=='
const fileBox = () => screen.getByLabelText('Add image') as HTMLInputElement
const pick = (file: File = PNG) => userEvent.upload(fileBox(), file)
const chosen = async (onAdd: (image: string, caption: string) => boolean = () => true) => {
  render(<AddImageButton onAdd={onAdd} read={async () => SMALL} />)
  await pick()
  return screen.findByRole('form', { name: 'New image' })
}

describe('AddImageButton', () => {
  it('pick: an Add image file box for images, offering the camera roll on a phone', () => {
    const { container } = render(<AddImageButton onAdd={() => true} />)
    const input = fileBox()
    expect(input.id).toBe('add-image-file')
    expect(input.type).toBe('file')
    expect(input.getAttribute('accept')).toBe('image/*')
    expect(input.hasAttribute('capture')).toBe(false)
    expect(input.multiple).toBe(false)
    expect(container.querySelector('div.add-image')?.contains(input)).toBe(true)
    expect(screen.queryByRole('form')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('reading: while the image is made to fit, it says so and the file box is off', async () => {
    let finish: (url: string) => void = () => undefined
    const read = vi.fn(() => new Promise<string>((resolve) => { finish = resolve }))
    render(<AddImageButton onAdd={() => true} read={read} />)
    await pick()
    expect(read).toHaveBeenCalledTimes(1)
    expect((read.mock.calls[0] as unknown[])[0]).toBeInstanceOf(Blob)
    expect(screen.getByRole('status').textContent).toBe('Making the image fit…')
    expect(fileBox().disabled).toBe(true)
    expect(fileBox().value).toBe('')
    await act(async () => { finish(SMALL) })
    expect(screen.queryByRole('status')).toBeNull()
    expect(fileBox().disabled).toBe(false)
    expect(screen.getByRole('form', { name: 'New image' })).toBeTruthy()
  })

  it('default-read: left out, the file is read in the browser, and a small PNG is kept as it is', async () => {
    render(<AddImageButton onAdd={() => true} />)
    await pick()
    const form = await screen.findByRole('form', { name: 'New image' })
    expect(form.querySelector('img')?.getAttribute('src')).toBe(SMALL)
  })

  it('read-failed: a file that cannot be read says why, until another file is chosen', async () => {
    const read = vi.fn<(file: Blob) => Promise<string>>()
      .mockRejectedValueOnce(new Error('Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.'))
      .mockResolvedValueOnce(SMALL)
    render(<AddImageButton onAdd={() => true} read={read} />)
    await pick()
    expect((await screen.findByRole('alert')).textContent).toBe('Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.')
    expect(screen.queryByRole('status')).toBeNull()
    expect(fileBox().disabled).toBe(false)
    expect(screen.queryByRole('form')).toBeNull()
    await pick()
    expect(await screen.findByRole('form', { name: 'New image' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('caption-form: the chosen image shows with an optional caption box, Add to task and Cancel', async () => {
    const form = await chosen()
    expect(form.className).toBe('add-image-form')
    const img = form.querySelector('div.task-image > img')
    expect(img?.getAttribute('src')).toBe(SMALL)
    expect(img?.getAttribute('alt')).toBe('The chosen image')
    const caption = screen.getByLabelText('Caption (optional)') as HTMLInputElement
    expect(caption.id).toBe('add-image-caption')
    expect(caption.type).toBe('text')
    expect(caption.hasAttribute('maxlength')).toBe(false)
    expect(caption.hasAttribute('required')).toBe(false)
    expect(document.activeElement).toBe(caption)
    const buttons = Array.from(form.querySelectorAll('button'))
    expect(buttons.map((b) => [b.textContent, b.type])).toEqual([['Add to task', 'submit'], ['Cancel', 'button']])
    expect(buttons[1].className).toBe('secondary')
    // The file box stays, to choose another.
    expect(fileBox()).toBeTruthy()
  })

  it('add: Add to task (or Enter) gives the image and caption; the form goes only when it was added', async () => {
    const onAdd = vi.fn<(image: string, caption: string) => boolean>().mockReturnValueOnce(false).mockReturnValueOnce(true)
    await chosen(onAdd)
    await userEvent.type(screen.getByLabelText('Caption (optional)'), 'Menu before')
    await userEvent.click(screen.getByRole('button', { name: 'Add to task' }))
    expect(onAdd).toHaveBeenLastCalledWith(SMALL, 'Menu before')
    // Refused: everything stays as it was, so the person can fix the caption.
    expect(screen.getByRole('form', { name: 'New image' })).toBeTruthy()
    expect((screen.getByLabelText('Caption (optional)') as HTMLInputElement).value).toBe('Menu before')
    await userEvent.type(screen.getByLabelText('Caption (optional)'), '{Enter}')
    expect(onAdd).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('form')).toBeNull()
  })

  it('cancel: Cancel drops the image without adding it', async () => {
    const onAdd = vi.fn(() => true)
    await chosen(onAdd)
    await userEvent.type(screen.getByLabelText('Caption (optional)'), 'Not this one')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('form')).toBeNull()
    expect(onAdd).not.toHaveBeenCalled()
    await pick()
    await screen.findByRole('form', { name: 'New image' })
    expect((screen.getByLabelText('Caption (optional)') as HTMLInputElement).value).toBe('')
  })

  it('escape: Escape in the form cancels it and goes no further, so Task details stays open', async () => {
    const outer = vi.fn()
    const onAdd = vi.fn(() => true)
    render(<div onKeyDown={outer}><AddImageButton onAdd={onAdd} read={async () => SMALL} /></div>)
    await pick()
    await screen.findByRole('form', { name: 'New image' })
    fireEvent.keyDown(screen.getByLabelText('Caption (optional)'), { key: 'Escape' })
    expect(screen.queryByRole('form')).toBeNull()
    expect(onAdd).not.toHaveBeenCalled()
    expect(outer).not.toHaveBeenCalled()
  })

  it('shrink-and-add: a large image is made to fit under 80 KB and added with its caption', async () => {
    // A stand-in for the browser's drawing of a 4000 by 3000 photo: a bigger, better picture gives a longer data URL.
    const photo: Picture = { width: 4000, height: 3000, jpeg: (w, h, q) => 'data:image/jpeg;base64,' + 'A'.repeat(Math.round((w * h * q) / 4)) }
    const big = new File([new Uint8Array(70000)], 'photo.png', { type: 'image/png' })
    const onAdd = vi.fn<(image: string, caption: string) => boolean>(() => true)
    render(<AddImageButton onAdd={onAdd} read={(file) => readImageFile(file, IMAGE_LIMIT, async () => photo)} />)
    await pick(big)
    await screen.findByRole('form', { name: 'New image' })
    await userEvent.type(screen.getByLabelText('Caption (optional)'), 'Bug on the menu')
    await userEvent.click(screen.getByRole('button', { name: 'Add to task' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
    const [image, caption] = onAdd.mock.calls[0]
    expect(image.startsWith('data:image/jpeg;base64,')).toBe(true)
    expect(image.length).toBeLessThanOrEqual(IMAGE_LIMIT)
    expect(caption).toBe('Bug on the menu')
    // The task takes it: addImage accepts what the button gives.
    const data = addImage(sampleData([sampleTask('t', 'shop')]), 't', image, caption, new Date('2027-03-05T09:00:00.000Z'), () => 'i1')
    expect(data.tasks[0].attachments).toEqual([{ id: 'i1', kind: 'image', data: image, caption: 'Bug on the menu', at: '2027-03-05T09:00:00.000Z' }])
  })
})
