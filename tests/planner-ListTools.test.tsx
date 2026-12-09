// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListTools } from '../src/planner/ListTools.tsx'

const list = { id: 'shop', name: 'Shopping', areaId: null, updatedAt: '2027-03-01T00:00:00.000Z' }

describe('ListTools', () => {
  it('folded', () => {
    const { container } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(container.querySelector('details.list-tools summary')?.textContent).toBe('List options')
  })
  it('rename', async () => {
    const onRename = vi.fn(() => true)
    render(<ListTools list={list} onRename={onRename} onDelete={() => undefined} />)
    const input = screen.getByLabelText('List name') as HTMLInputElement
    expect(input.value).toBe('Shopping')
    await userEvent.clear(input)
    await userEvent.type(input, 'Groceries')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(onRename).toHaveBeenCalledWith('Groceries')
  })
  it('delete-confirm', async () => {
    const onDelete = vi.fn()
    render(<ListTools list={list} onRename={() => true} onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByText('This deletes the list and all its tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByText('This deletes the list and all its tasks.')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Delete list' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this list' }))
    expect(onDelete).toHaveBeenCalled()
  })
})
