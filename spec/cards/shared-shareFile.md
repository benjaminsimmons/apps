# shared shareFile.ts

**File:** `src/shared/shareFile.ts`
**Tests:** `tests/shared-shareFile.test.ts`
**Depends on:** `src/shared/download.ts`

## Purpose
Hands a file to a phone's share sheet, so it can go by email or a message, or downloads it ("Export a list to json to email its details").

## Rules
- **share**: `shareOrDownload(win, fileName, text, type, title)` makes a `File` of `text` with `type`. When `win.matchMedia('(pointer: coarse)')` matches and `navigator.share` and `navigator.canShare` exist and `canShare({ files: [file] })` is true, it calls `share({ files: [file], title })` and gives `'shared'`.
- **cancel**: a share that fails with the name `AbortError` (the sheet was closed) gives `'cancelled'` and downloads nothing.
- **download**: otherwise, or when the share fails in any other way, it calls `downloadText(win.document, fileName, text, type)` and gives `'downloaded'`.

## Out of scope
Binary files, and saying in the page what happened.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
