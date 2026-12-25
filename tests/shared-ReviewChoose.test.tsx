// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReviewChoose, type ReviewChooseProps } from '../src/shared/ReviewChoose.tsx'

const props = (extra: Partial<ReviewChooseProps> = {}): ReviewChooseProps => ({
  source: '4 meals from Ketan.json',
  rows: [
    { id: 'tacos', kind: 'new', title: 'Fish tacos', lines: ['Fish, 500 g', 'Fry the fish.'] },
    { id: 'curry', kind: 'changed', title: 'Curry', lines: [] },
    { id: 'pie', kind: 'same', title: 'Pie', lines: [] },
    { id: 'soup', kind: 'removed', title: 'Soup', lines: ['Leek'] },
  ],
  onImport: vi.fn(), onCancel: vi.fn(), ...extra,
})

describe('ReviewChoose', () => {
  it('heading, kinds and rows', () => {
    const { container } = render(<ReviewChoose {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Review before importing' }).id).toBe('review-title')
    expect(screen.getByText('From 4 meals from Ketan.json. Tick what you want to keep. Nothing is saved until you import.')).toBeTruthy()
    expect(screen.getByText('1 item is the same as yours and is left out.')).toBeTruthy()
    expect([...container.querySelectorAll('article.review-row label')].map((l) => l.textContent)).toEqual(['Fish tacos (new)', 'Curry (changes yours)', 'Soup (removes yours)'])
    expect(screen.getAllByRole('checkbox').every((c) => (c as HTMLInputElement).checked)).toBe(true)
    expect(container.querySelectorAll('article.review-row details').length).toBe(2)
    expect([...container.querySelectorAll('article.review-row')][0].querySelectorAll('li').length).toBe(2)
  })

  it('kinds: plural for several same items', () => {
    const p = props()
    render(<ReviewChoose {...p} rows={[...p.rows, { id: 'pie2', kind: 'same', title: 'Pie 2', lines: [] }]} />)
    expect(screen.getByText('2 items are the same as yours and are left out.')).toBeTruthy()
  })

  it('buttons: import all, import ticked, cancel', async () => {
    const p = props()
    render(<ReviewChoose {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Import all' }))
    expect(p.onImport).toHaveBeenLastCalledWith(['tacos', 'curry', 'soup'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Curry (changes yours)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Import ticked' }))
    expect(p.onImport).toHaveBeenLastCalledWith(['tacos', 'soup'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fish tacos (new)' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Soup (removes yours)' }))
    expect((screen.getByRole('button', { name: 'Import ticked' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(p.onCancel).toHaveBeenCalledTimes(1)
  })

  it('nothing and close', async () => {
    const p = props({ rows: [{ id: 'pie', kind: 'same', title: 'Pie', lines: [] }] })
    render(<ReviewChoose {...p} />)
    expect(screen.getByText('Nothing new here: everything is the same as yours.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Import all' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(p.onCancel).toHaveBeenCalledTimes(1)
  })
})
