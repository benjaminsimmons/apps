// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useTaskDrop } from '../src/planner/useTaskDrop.ts'

// "Have a sprint planning mode": the drop code the menu's Focus plan box and the sprint plans share.
function Box({ onTask }: { onTask?: (taskId: string) => void }) {
  const drop = useTaskDrop(onTask)
  return <div data-testid="box" className={drop.over ? 'over' : ''} {...drop.props} />
}
const task = { types: ['text/plain', 'application/x-planner-task'], getData: (t: string) => (t === 'application/x-planner-task' ? 'q' : '') }
const list = { types: ['text/plain', 'application/x-planner-list'], getData: () => 'shop' }

describe('useTaskDrop', () => {
  it('task-drop: a dragged task is highlighted over the box and handed over on drop', () => {
    const onTask = vi.fn()
    const { getByTestId } = render(<Box onTask={onTask} />)
    const box = getByTestId('box')
    fireEvent.dragOver(box, { dataTransfer: task })
    expect(box.className).toBe('over')
    fireEvent.drop(box, { dataTransfer: task })
    expect(onTask).toHaveBeenCalledWith('q')
    expect(box.className).toBe('')
  })
  it('task-only: anything else dragged is ignored, and the highlight goes when the drag leaves', () => {
    const onTask = vi.fn()
    const { getByTestId } = render(<Box onTask={onTask} />)
    const box = getByTestId('box')
    fireEvent.dragOver(box, { dataTransfer: list })
    expect(box.className).toBe('')
    fireEvent.drop(box, { dataTransfer: list })
    expect(onTask).not.toHaveBeenCalled()
    fireEvent.dragOver(box, { dataTransfer: task })
    fireEvent.dragLeave(box)
    expect(box.className).toBe('')
  })
  it('no-handler: without a handler nothing is highlighted or taken', () => {
    const { getByTestId } = render(<Box />)
    const box = getByTestId('box')
    fireEvent.dragOver(box, { dataTransfer: task })
    expect(box.className).toBe('')
  })
})
