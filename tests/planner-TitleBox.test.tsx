// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TitleBox } from '../src/planner/TitleBox.tsx'

const show = (onChange = vi.fn(), onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())) => {
  render(<form onSubmit={onSubmit}><label htmlFor="t">Title</label><TitleBox id="t" value="Buy milk" onChange={onChange} /></form>)
  return { box: screen.getByLabelText('Title') as HTMLTextAreaElement, onChange, onSubmit }
}

describe('TitleBox', () => {
  it('box', () => {
    const { box } = show()
    expect([box.tagName, box.className, box.rows, box.value]).toEqual(['TEXTAREA', 'title-box', 1, 'Buy milk'])
  })
  it('enter-submits', () => {
    const { box, onSubmit, onChange } = show()
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(fireEvent.keyDown(box, { key: 'Enter' }), 'the line break is stopped').toBe(false)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })
  it('one-line', () => {
    const { box, onChange } = show()
    fireEvent.change(box, { target: { value: 'Buy milk\r\n  and bread\n\nand jam' } })
    expect(onChange).toHaveBeenCalledWith('Buy milk and bread and jam')
  })
  it('grows', () => {
    const height = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(88)
    const { box } = show()
    expect(box.style.height).toBe('88px')
    height.mockRestore()
  })
})
