// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { AttachmentBox } from '../src/shared/AttachmentBox.tsx'
import { AttachmentKeyContext, AttachmentStoreContext } from '../src/shared/attachContext.ts'
import type { AttachmentFolder, AttachmentStore } from '../src/shared/attachments.ts'

function memoryStore(startWith: AttachmentFolder | null, fail = ''): AttachmentStore & { added: string[] } {
  let folder = startWith
  const added: string[] = []
  return {
    label: 'Google Drive', added,
    list: () => Promise.resolve(folder),
    add: (key, files) => {
      if (fail !== '') return Promise.reject(new Error(fail))
      added.push(...files.map((f) => key.title + '/' + f.name))
      folder = { ref: 'https://drive.google.com/drive/folders/d1', href: 'https://drive.google.com/drive/folders/d1', files: [...(folder?.files ?? []), ...files.map((f) => ({ name: f.name, href: 'https://drive.google.com/file/d/' + f.name }))] }
      return Promise.resolve(folder)
    },
  }
}

function Boxed({ store, saved = '', onChange = () => undefined }: { store: AttachmentStore | null; saved?: string; onChange?: (ref: string) => void }) {
  return (
    <AttachmentStoreContext.Provider value={store}>
      <AttachmentKeyContext.Provider value={{ id: 't1', title: 'Fix gate' }}>
        <AttachmentBox id="detail-custom-f1" name="Files" saved={saved} onChange={onChange} />
      </AttachmentKeyContext.Provider>
    </AttachmentStoreContext.Provider>
  )
}

describe('AttachmentBox', () => {
  it('no-store: data kept only in this browser explains how to attach', () => {
    render(<Boxed store={null} saved="" />)
    const box = screen.getByLabelText('Files') as HTMLInputElement
    expect([box.id, box.type, box.disabled]).toEqual(['detail-custom-f1', 'file', true])
    expect(screen.getByText('To attach files, save your data in Google Drive or a folder you chose (Settings).')).toBeTruthy()
  })
  it('list: the files and an Open folder link', async () => {
    render(<Boxed store={memoryStore({ ref: 'https://drive.google.com/drive/folders/d1', href: 'https://drive.google.com/drive/folders/d1', files: [{ name: 'quote.pdf', href: 'https://drive.google.com/file/d/q' }] })} />)
    const file = await screen.findByRole('link', { name: 'quote.pdf' })
    expect(file.getAttribute('href')).toBe('https://drive.google.com/file/d/q')
    expect(screen.getByRole('link', { name: 'Open Files folder in Google Drive' }).getAttribute('href')).toBe('https://drive.google.com/drive/folders/d1')
  })
  it('empty: says when nothing is attached', async () => {
    render(<Boxed store={memoryStore(null)} />)
    expect(await screen.findByText('No files attached yet.')).toBeTruthy()
  })
  it('add: chosen files go to the task folder, and the field keeps its link', async () => {
    const store = memoryStore(null)
    const refs: string[] = []
    render(<Boxed store={store} onChange={(r) => refs.push(r)} />)
    await screen.findByText('No files attached yet.')
    await userEvent.upload(screen.getByLabelText('Files'), [new File(['a'], 'a.pdf'), new File(['b'], 'b.jpg')])
    expect(await screen.findByRole('link', { name: 'b.jpg' })).toBeTruthy()
    expect(store.added).toEqual(['Fix gate/a.pdf', 'Fix gate/b.jpg'])
    expect(refs).toEqual(['https://drive.google.com/drive/folders/d1'])
  })
  it('saved-folder: the folder the task already points to is passed on, so a repeating task\'s next copy finds its files', async () => {
    const asked: (string | undefined)[] = []
    const store = memoryStore(null)
    const watched: AttachmentStore = { ...store, list: (key) => { asked.push(key.ref); return store.list(key) } }
    render(<Boxed store={watched} saved="https://drive.google.com/drive/folders/d1" />)
    await screen.findByText('No files attached yet.')
    expect(asked).toEqual(['https://drive.google.com/drive/folders/d1'])
  })
  it('folder-path: a folder the browser cannot link to is named instead', async () => {
    render(<Boxed store={memoryStore({ ref: 'Home/Planner attachments/Fix gate [t1]', href: null, files: [] })} />)
    expect(await screen.findByText('Kept in Home/Planner attachments/Fix gate [t1]')).toBeTruthy()
  })
  it('error: a failed attach is shown', async () => {
    render(<Boxed store={memoryStore(null, 'Google Drive error 403 while attaching files.')} />)
    await screen.findByText('No files attached yet.')
    await userEvent.upload(screen.getByLabelText('Files'), new File(['a'], 'a.pdf'))
    expect((await screen.findByRole('alert')).textContent).toBe('Google Drive error 403 while attaching files.')
  })
})
