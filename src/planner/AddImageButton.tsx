import { useState, type ChangeEvent, type FormEvent, type JSX, type KeyboardEvent } from 'react'
import { IMAGE_LIMIT } from './taskImages.ts'
import { readImageFile } from '../shared/imageFile.ts'

export interface AddImageButtonProps {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) with its caption to the task; false when it could not be added, and the page says why. */
  onAdd: (image: string, caption: string) => boolean
  /** Reads a chosen file as a data URL under 80 KB; left out, `readImageFile(file, IMAGE_LIMIT)`. Tests pass a stand-in. */
  read?: (file: Blob) => Promise<string>
}

/** The Add image file box, and the chosen image with its caption box until it is added or cancelled. */
export function AddImageButton({ onAdd, read }: AddImageButtonProps): JSX.Element {
  const [reading, setReading] = useState(false)
  const [failed, setFailed] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [caption, setCaption] = useState('')

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    // So the same file can be chosen again.
    event.target.value = ''
    setImage(null)
    setCaption('')
    setFailed('')
    setReading(true)
    const reader = read ?? ((f: Blob) => readImageFile(f, IMAGE_LIMIT))
    reader(file).then(
      (url) => { setReading(false); setImage(url) },
      (error: unknown) => { setReading(false); setFailed(error instanceof Error ? error.message : String(error)) },
    )
  }

  const cancel = () => {
    setImage(null)
    setCaption('')
  }

  const add = (event: FormEvent) => {
    event.preventDefault()
    if (image !== null && onAdd(image, caption)) cancel()
  }

  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // Task details behind it stays open.
    event.stopPropagation()
    cancel()
  }

  return (
    <div className="add-image">
      <label htmlFor="add-image-file">Add image</label>
      <input id="add-image-file" type="file" accept="image/*" disabled={reading} onChange={choose} />
      {reading && <p role="status">Making the image fit…</p>}
      {failed !== '' && <p role="alert">{failed}</p>}
      {image !== null && (
        <form className="add-image-form" aria-label="New image" onSubmit={add} onKeyDown={escape}>
          <div className="task-image"><img src={image} alt="The chosen image" /></div>
          <label htmlFor="add-image-caption">Caption (optional)</label>
          <input id="add-image-caption" type="text" value={caption} onChange={(e) => setCaption(e.target.value)} autoFocus />
          <button type="submit">Add to task</button>
          <button type="button" className="secondary" onClick={cancel}>Cancel</button>
        </form>
      )}
    </div>
  )
}
