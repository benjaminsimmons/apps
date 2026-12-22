// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SearchGrid } from '../src/planner/SearchGrid.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('SearchGrid', () => {
  it('drag-rows: each result row can be dragged onto a plan or list in the menu', () => {
    // "Have a sprint planning mode"
    const d = sampleData([sampleTask('a', 'tasks', { title: 'Wash the windows' })])
    render(<SearchGrid data={d} tasks={d.tasks} layoutId={null} onOpen={vi.fn()} />)
    const row = screen.getByRole('button', { name: 'Wash the windows' }).closest('tr') as HTMLElement
    expect(row.getAttribute('draggable')).toBe('true')
    const setData = vi.fn()
    fireEvent.dragStart(row, { dataTransfer: { setData, effectAllowed: '' } })
    expect(setData).toHaveBeenCalledWith('application/x-planner-task', 'a')
  })
})
