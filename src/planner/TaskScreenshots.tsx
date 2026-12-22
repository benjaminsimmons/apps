/** A task's images in Task details, such as Claude's before and after screenshots: thumbnails that open full size ("Planner: show Claude's screenshots on a task"). */
import { useState, type JSX } from 'react'
import type { Task } from './types.ts'
import { imageTime, taskImages } from './taskImages.ts'

export interface TaskScreenshotsProps {
  task: Task
}

/** The task's images as thumbnails, oldest first, each opening full size; nothing when it has none. */
export function TaskScreenshots({ task }: TaskScreenshotsProps): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null)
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
