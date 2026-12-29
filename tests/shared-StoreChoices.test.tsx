// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OneDriveChoiceContext } from '../src/shared/oneDriveChoice.ts'
import { StoreChoices, type StoreChoicesProps } from '../src/shared/StoreChoices.tsx'

const STORAGE_TEXT = 'This browser keeps widgets on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your widgets sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. With a folder or Google Drive, each device also keeps its own copy, so the app works with no internet and syncs when it is back. This choice is for all the apps.'
const ONEDRIVE_TEXT = "OneDrive keeps them in the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account."
const NO_FOLDER_TEXT = 'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your widgets in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. Restore a backup there brings it back.'

const props = (extra: Partial<StoreChoicesProps> = {}): StoreChoicesProps => ({
  things: 'widgets', storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(), ...extra,
})
const names = (container: HTMLElement) => Array.from(container.querySelectorAll('div.choices > button')).map((b) => b.textContent)

describe('StoreChoices', () => {
  it('saved-in', () => {
    const { container } = render(<StoreChoices {...props({ storeLabel: 'OneDrive' })} />)
    expect(container.querySelector('p > strong')?.textContent).toBe('OneDrive')
    expect(container.querySelector('p')?.textContent).toBe('Saved in: OneDrive')
  })
  it('storage-text', () => {
    render(<StoreChoices {...props()} />)
    expect(screen.getByText(STORAGE_TEXT).tagName).toBe('P')
  })
  it('choices', async () => {
    const p = props()
    const { container, rerender } = render(<StoreChoices {...p} />)
    expect(names(container)).toEqual(['Keep in this browser', 'Use a folder', 'Use Google Drive'])
    for (const b of Array.from(container.querySelectorAll('div.choices > button'))) expect(b.getAttribute('type')).toBe('button')
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    expect(p.onUseBrowser).toHaveBeenCalledTimes(1)
    expect(p.onUseFolder).toHaveBeenCalledTimes(1)
    expect(p.onUseDrive).toHaveBeenCalledTimes(1)
    rerender(<StoreChoices {...props({ canUseFolder: false, onUseDrive: null })} />)
    expect(names(container)).toEqual(['Keep in this browser'])
  })
  it('onedrive-text', async () => {
    const onUseOneDrive = vi.fn()
    const { container } = render(<OneDriveChoiceContext.Provider value={onUseOneDrive}><StoreChoices {...props()} /></OneDriveChoiceContext.Provider>)
    expect(screen.getByText(ONEDRIVE_TEXT).tagName).toBe('P')
    expect(names(container)).toEqual(['Keep in this browser', 'Use a folder', 'Use Google Drive', 'Use OneDrive'])
    await userEvent.click(screen.getByRole('button', { name: 'Use OneDrive' }))
    expect(onUseOneDrive).toHaveBeenCalledTimes(1)
  })
  it('onedrive-text: hidden when OneDrive is not set up', () => {
    render(<StoreChoices {...props()} />)
    expect(screen.queryByText(ONEDRIVE_TEXT)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Use OneDrive' })).toBeNull()
  })
  it('no-folder', () => {
    const { rerender } = render(<StoreChoices {...props({ canUseFolder: false })} />)
    expect(screen.getByText(NO_FOLDER_TEXT).tagName).toBe('P')
    rerender(<StoreChoices {...props({ canUseFolder: true })} />)
    expect(screen.queryByText(NO_FOLDER_TEXT)).toBeNull()
  })
  it('fragment', () => {
    const { container } = render(<OneDriveChoiceContext.Provider value={vi.fn()}><StoreChoices {...props({ canUseFolder: false })} /></OneDriveChoiceContext.Provider>)
    expect(Array.from(container.children).map((e) => e.tagName)).toEqual(['P', 'P', 'P', 'P', 'DIV'])
    expect(Array.from(container.children).slice(1, 4).map((e) => e.textContent)).toEqual([STORAGE_TEXT, ONEDRIVE_TEXT, NO_FOLDER_TEXT])
    expect(container.querySelector('h2, section')).toBeNull()
  })
})
