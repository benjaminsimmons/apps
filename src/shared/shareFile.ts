import { downloadText } from './download.ts'

/** What became of the file: shared through the share sheet, downloaded, or the share sheet closed without sharing. */
export type ShareResult = 'shared' | 'downloaded' | 'cancelled'

/**
 * Offers a text file to the share sheet on a touch screen that can share files, so it can go by email or a message;
 * anywhere else, or when sharing fails, downloads it.
 */
export async function shareOrDownload(win: Window, fileName: string, text: string, type: string, title: string): Promise<ShareResult> {
  const nav = win.navigator
  const file = new File([text], fileName, { type })
  const touch = typeof win.matchMedia === 'function' && win.matchMedia('(pointer: coarse)').matches
  if (touch && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title })
      return 'shared'
    } catch (e) {
      if ((e as { name?: unknown } | null)?.name === 'AbortError') return 'cancelled'
    }
  }
  downloadText(win.document, fileName, text, type)
  return 'downloaded'
}
