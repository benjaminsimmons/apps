// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailNotesFull } from '../src/planner/DetailNotesFull.tsx'

describe('DetailNotesFull', () => {
  it('done: Done and Escape both go back, and Escape stops here', () => {
    const onChange = vi.fn()
    const onDone = vi.fn()
    const outside = vi.fn()
    render(<div onKeyDown={outside}><DetailNotesFull notes="One" onChange={onChange} onDone={onDone} /></div>)
    const box = screen.getByLabelText('Notes, full screen')
    fireEvent.change(box, { target: { value: 'Two' } })
    expect(onChange).toHaveBeenCalledExactlyOnceWith('Two')
    fireEvent.keyDown(box, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onDone).toHaveBeenCalledTimes(2)
    expect(outside).not.toHaveBeenCalled()
  })
})
