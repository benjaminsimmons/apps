// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OneDriveChoiceContext } from '../src/shared/oneDriveChoice.ts'
import { StoreChoices, type StoreChoicesProps } from '../src/shared/StoreChoices.tsx'

const ONEDRIVE_TEXT = "In the apps' own folder in your OneDrive, so your iPhone and your computers share them. You sign in with your Microsoft account."
const NO_FOLDER_TEXT = 'This browser cannot use a folder, as on an iPhone or iPad. To keep a copy of your widgets in the Files app, press Download backup on Import and export: it goes to Downloads in Files, and from there you can move it to On My iPhone or OneDrive. To bring it back, press Restore a backup on Import and export.'

const props = (extra: Partial<StoreChoicesProps> = {}): StoreChoicesProps => ({
  things: 'widgets', storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(), ...extra,
})
const names = (container: HTMLElement) => Array.from(container.querySelectorAll('.store-choice > button')).map((b) => b.textContent)
const inUse = () => screen.getAllByRole('listitem').filter((li) => li.getAttribute('aria-current') === 'true').map((li) => li.querySelector('h3')?.textContent)

describe('StoreChoices', () => {
  it('saved-in', () => {
    const { container } = render(<StoreChoices {...props({ storeLabel: 'OneDrive' })} />)
    expect(container.querySelector('p')?.textContent).toBe('Saved in: OneDrive')
  })
  it('in-use: only the choice in use is marked, and it offers what can be done again', () => {
    const all = (storeLabel: string) => <OneDriveChoiceContext.Provider value={vi.fn()}><StoreChoices {...props({ storeLabel })} /></OneDriveChoiceContext.Provider>
    const { container, rerender } = render(all('This browser'))
    expect(inUse()).toEqual(['This browserIn use now'])
    expect(names(container)).toEqual(['Use Google Drive', 'Use OneDrive', 'Use a folder'])
    rerender(all('Google Drive'))
    expect(inUse()).toEqual(['Google DriveIn use now'])
    expect(names(container)).toEqual(['Keep in this browser', 'Sign in to Google Drive again', 'Use OneDrive', 'Use a folder'])
    rerender(all('OneDrive'))
    expect(inUse()).toEqual(['OneDriveIn use now'])
    for (const folder of ['Folder: My things', 'A folder you chose']) {
      rerender(all(folder))
      expect(inUse()).toEqual(['A folderIn use now'])
      expect(names(container).at(-1)).toBe('Choose another folder')
    }
  })
  it('choices: each button does its own', async () => {
    const p = props()
    const { container, rerender } = render(<StoreChoices {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    rerender(<StoreChoices {...p} storeLabel="Google Drive" />)
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    for (const done of [p.onUseBrowser, p.onUseFolder, p.onUseDrive]) expect(done).toHaveBeenCalledTimes(1)
    rerender(<StoreChoices {...props({ canUseFolder: false, onUseDrive: null })} />)
    expect(names(container)).toEqual([])
  })
  it('onedrive: hidden when OneDrive is not set up', async () => {
    const onUseOneDrive = vi.fn()
    const { unmount } = render(<OneDriveChoiceContext.Provider value={onUseOneDrive}><StoreChoices {...props()} /></OneDriveChoiceContext.Provider>)
    expect(screen.getByText(ONEDRIVE_TEXT)).toBeTruthy()
    expect(screen.getByText(/^Nothing is deleted from the place you leave\./).textContent).toContain('Google Drive or OneDrive')
    await userEvent.click(screen.getByRole('button', { name: 'Use OneDrive' }))
    expect(onUseOneDrive).toHaveBeenCalledTimes(1)
    unmount()
    render(<StoreChoices {...props()} />)
    expect(screen.queryByText(ONEDRIVE_TEXT)).toBeNull()
    expect(screen.getByText(/^Nothing is deleted from the place you leave\./).textContent).not.toContain('OneDrive')
  })
  it('switching: says what comes along, and that the choice is for all the apps', () => {
    render(<StoreChoices {...props()} />)
    expect(screen.getByText('What happens if I switch?').tagName).toBe('SUMMARY')
    expect(screen.getByText(/If your widgets are there already, you see those instead\.$/)).toBeTruthy()
    expect(screen.getByText(/^This choice is for all the apps\./)).toBeTruthy()
  })
  it('no-folder', () => {
    const { rerender } = render(<StoreChoices {...props({ canUseFolder: false })} />)
    expect(screen.getByText(NO_FOLDER_TEXT).tagName).toBe('P')
    rerender(<StoreChoices {...props({ canUseFolder: true })} />)
    expect(screen.queryByText(NO_FOLDER_TEXT)).toBeNull()
  })
})
