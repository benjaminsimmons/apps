// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useDragOrder } from '../src/planner/useDragOrder.ts'

function Rows({ order, onOrder, kind }: { order: string[]; onOrder: (ids: string[]) => void; kind?: string }) {
  const drag = useDragOrder(order, onOrder, kind)
  return (
    <ul>
      {order.map((id) => <li key={id} data-testid={id} {...drag.rowProps(id)}>{id}</li>)}
      <li data-testid="state">{(drag.dragging ?? '-') + ' ' + (drag.over ?? '-')}</li>
    </ul>
  )
}
const state = () => screen.getByTestId('state').textContent

describe('useDragOrder', () => {
  it('start', () => {
    render(<Rows order={['a', 'b']} onOrder={() => undefined} />)
    expect(screen.getByTestId('a').getAttribute('draggable')).toBe('true')
    fireEvent.dragStart(screen.getByTestId('a'))
    expect(state()).toBe('a -')
  })
  it('over', () => {
    render(<Rows order={['a', 'b']} onOrder={() => undefined} />)
    fireEvent.dragStart(screen.getByTestId('a'))
    const ev = fireEvent.dragOver(screen.getByTestId('b'))
    expect(ev).toBe(false)
    expect(state()).toBe('a b')
  })
  it('drop', () => {
    const onOrder = vi.fn()
    render(<Rows order={['a', 'b', 'c']} onOrder={onOrder} />)
    fireEvent.dragStart(screen.getByTestId('a'))
    fireEvent.dragOver(screen.getByTestId('c'))
    fireEvent.drop(screen.getByTestId('c'))
    expect(onOrder).toHaveBeenCalledTimes(1)
    expect(onOrder).toHaveBeenCalledWith(['b', 'c', 'a'])
    expect(state()).toBe('- -')
  })
  it('drop-self', () => {
    const onOrder = vi.fn()
    render(<Rows order={['a', 'b']} onOrder={onOrder} />)
    fireEvent.drop(screen.getByTestId('b'))
    fireEvent.dragStart(screen.getByTestId('a'))
    fireEvent.drop(screen.getByTestId('a'))
    expect(onOrder).not.toHaveBeenCalled()
  })
  it('end', () => {
    render(<Rows order={['a', 'b']} onOrder={() => undefined} />)
    fireEvent.dragStart(screen.getByTestId('a'))
    fireEvent.dragOver(screen.getByTestId('b'))
    fireEvent.dragEnd(screen.getByTestId('a'))
    expect(state()).toBe('- -')
  })
  it('kind', () => {
    const setData = vi.fn()
    render(<Rows order={['a', 'b']} onOrder={() => undefined} kind="task" />)
    fireEvent.dragStart(screen.getByTestId('a'), { dataTransfer: { setData, effectAllowed: '' } })
    expect(setData).toHaveBeenCalledWith('text/plain', 'a')
    expect(setData).toHaveBeenCalledWith('application/x-planner-task', 'a')
  })
})
