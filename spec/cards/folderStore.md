# folderStore.ts

**File:** `src/shared/folderStore.ts`
**Tests:** `tests/folderStore.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
Keeps an app's files in a folder the user picked on their computer (Chrome and Edge's folder access).
If that folder is inside OneDrive, Google Drive or Dropbox, the files sync with no extra work.

## Interface
```ts
import type { TextStore } from './storage.ts'

/** The parts of the browser's file and folder handles this file uses. */
export interface FileLike {
  text(): Promise<string>
}
export interface WritableLike {
  write(data: string): Promise<void>
  close(): Promise<void>
}
export interface FileHandleLike {
  getFile(): Promise<FileLike>
  createWritable(): Promise<WritableLike>
}
export interface FolderHandleLike {
  name: string
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandleLike>
}

export function folderStore(folder: FolderHandleLike): TextStore
export function canPickFolder(win: object): boolean
```

This file declares and exports all four interfaces above itself, exactly as written. It never imports from `./folderStore.ts`.

## Rules
- **folder-kind**: `kind` is `'folder'` and `label` is `'Folder: '` followed by the folder's name. Example: a folder named `Planner data` gives `'Folder: Planner data'`.
- **folder-read**: `read(name)` calls `folder.getFileHandle(name)` with no options, then `getFile()`, then `text()`, and resolves to that text.
- **folder-read-missing**: when `getFileHandle` rejects with an error whose `name` is `'NotFoundError'` (browsers throw a `DOMException` with that name and a sentence as its message), `read` resolves to `null`. Check `err instanceof Error && err.name === 'NotFoundError'`, never the message. Any other error is thrown again.
- **folder-write**: `write(name, text)` calls `folder.getFileHandle(name, { create: true })`, then `createWritable()`, then `write(text)`, then `close()`, in that order.
- **can-pick-folder**: `canPickFolder(win)` is true only when `win` has a property named `showDirectoryPicker` (use `'showDirectoryPicker' in win`).

## Out of scope
Asking the user to pick the folder, remembering the folder between visits, permissions prompts.
