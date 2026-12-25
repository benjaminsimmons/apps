/** A task's images in Task details, such as Claude's before and after screenshots: thumbnails that open full size ("Planner: show Claude's screenshots on a task"). */
import { useState, type JSX } from 'react'
import type { Task } from './types.ts'
import { imageTime, taskImages } from './taskImages.ts'

export interface TaskScreenshotsProps {
  task: Task
  /** Takes the image off the task; false when it could not be. Left out, there is no Remove. */
  onRemove?: (imageId: string) => boolean
}

/** The task's images as thumbnails, oldest first, each opening full size and each with Remove, which asks first; nothing when it has none. */
export function TaskScreenshots({ task, onRemove }: TaskScreenshotsProps): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const images = taskImages(task)
  if (images.length === 0) return null
  const name = (i: number) => (images[i].caption === '' ? 'Screenshot ' + (i + 1) : images[i].caption)
  const shown = images.findIndex((image) => image.id === open)
  return (
    <section className="task-images" aria-label="Screenshots">
      <h3>Screenshots</h3>
      <ul>
        {images.map((image, i) => (
          <li key={image.id}>
            <button type="button" className="task-image" aria-label={'Show full size: ' + name(i)} onClick={() => setOpen(image.id)}>
              <img src={image.data} alt="" />
            </button>
            {image.caption !== '' && <p>{image.caption}</p>}
            <p className="task-image-time">{imageTime(image.at)}</p>
            {onRemove && (asking === image.id ? (
              <div className="image-remove" role="group" aria-label={'Remove ' + name(i) + '?'}>
                <p>Remove this image from the task? This cannot be undone.</p>
                <button type="button" className="danger" onClick={() => { if (onRemove(image.id)) setAsking(null) }}>Yes, remove it</button>
                <button type="button" className="secondary" autoFocus onClick={() => setAsking(null)}>Keep it</button>
              </div>
            ) : (
              <button type="button" className="secondary" aria-label={'Remove: ' + name(i)} onClick={() => setAsking(image.id)}>Remove</button>
            ))}
          </li>
        ))}
      </ul>
      {shown >= 0 && (
        <div className="image-full" role="dialog" aria-label={name(shown)}
          onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(null) } }}>
          <img src={images[shown].data} alt={name(shown)} />
          {images[shown].caption !== '' && <p>{images[shown].caption}</p>}
          <button type="button" aria-label="Close the image" autoFocus onClick={() => setOpen(null)}>Close</button>
        </div>
      )}
    </section>
  )
}
