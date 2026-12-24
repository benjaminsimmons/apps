import { fitImage, type Picture } from './imageFit.ts'

const UNREADABLE = 'Planner cannot open this file as an image: choose a photo, a PNG or a JPEG.'

/** Opens an image file in the browser, so it can be drawn smaller; rejects when the browser cannot read it. */
export async function openPicture(file: Blob): Promise<Picture> {
  // Decodes the file and turns a photo the right way up.
  const bitmap = await createImageBitmap(file)
  const jpeg = (w: number, h: number, quality: number): string => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    if (context === null) throw new Error('This browser cannot shrink images.')
    // See-through parts come out white.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, w, h)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, w, h)
    return canvas.toDataURL('image/jpeg', quality)
  }
  return { width: bitmap.width, height: bitmap.height, jpeg }
}

const dataUrl = (file: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(new Error(UNREADABLE))
  reader.readAsDataURL(file)
})

/** The file as a PNG or JPEG data URL of at most `limit` characters: as it is when it fits, otherwise shrunk and saved as a JPEG. */
export async function readImageFile(file: Blob, limit: number, open: (file: Blob) => Promise<Picture> = openPicture): Promise<string> {
  let url: string
  try {
    url = await dataUrl(file)
  } catch {
    throw new Error(UNREADABLE)
  }
  if ((url.startsWith('data:image/png;base64,') || url.startsWith('data:image/jpeg;base64,')) && url.length <= limit) return url
  let picture: Picture
  try {
    picture = await open(file)
  } catch {
    throw new Error(UNREADABLE)
  }
  return fitImage(picture, limit)
}
