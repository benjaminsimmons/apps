// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailCodeFields } from '../src/planner/DetailCodeFields.tsx'
import { startDraft } from '../src/planner/detailDraft.ts'
import { sampleTask } from './planner-fixtures.ts'

// "Planner: link a task's spec cards and branch"
const draft = (extra = {}) => startDraft(sampleTask('t', 'tasks', extra))
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('DetailCodeFields', () => {
  it('show', () => {
    const { container } = render(<DetailCodeFields draft={draft()} set={vi.fn()} show={() => false} repo="octo/planner" />)
    expect(container.innerHTML).toBe('')
  })
  it('fields', () => {
    const set = vi.fn()
    render(<DetailCodeFields draft={draft({ specCards: 'planner-paste', branch: 'paste-steps' })} set={set} show={(f) => f === 'code'} />)
    const cards = screen.getByLabelText('Spec cards') as HTMLTextAreaElement
    expect(cards.tagName).toBe('TEXTAREA')
    expect(cards.rows).toBe(3)
    expect(cards.value).toBe('planner-paste')
    expect((screen.getByLabelText('Branch') as HTMLInputElement).value).toBe('paste-steps')
    change('Spec cards', 'a\nb')
    change('Branch', 'main')
    expect(set.mock.calls.map((c) => c[0])).toEqual([{ specCards: 'a\nb' }, { branch: 'main' }])
  })
  it('links', () => {
    render(<DetailCodeFields draft={draft({ specCards: 'planner-paste\nstyles.md', branch: 'paste-steps' })} set={vi.fn()} show={() => true} repo="octo/planner" />)
    const list = screen.getByRole('list', { name: 'Links to the code' })
    expect(list.className).toBe('code-links')
    const links = within(list).getAllByRole('link')
    expect(links.map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')])).toEqual([
      ['planner-paste.md', 'https://github.com/octo/planner/blob/paste-steps/spec/cards/planner-paste.md', '_blank', 'noreferrer'],
      ['styles.md', 'https://github.com/octo/planner/blob/paste-steps/spec/cards/styles.md', '_blank', 'noreferrer'],
      ['paste-steps', 'https://github.com/octo/planner/tree/paste-steps', '_blank', 'noreferrer'],
    ])
    expect(screen.queryByText("Set the repository in App Builder's Settings to link these.")).toBeNull()
  })
  it('no-links', () => {
    render(<DetailCodeFields draft={draft()} set={vi.fn()} show={() => true} repo="octo/planner" />)
    expect(screen.queryByRole('list')).toBeNull()
  })
  it('no-repo', () => {
    const { container, rerender } = render(<DetailCodeFields draft={draft({ branch: 'x' })} set={vi.fn()} show={() => true} />)
    expect(container.querySelector('p.hint')?.textContent).toBe("Set the repository in App Builder's Settings to link these.")
    expect(screen.queryByRole('list')).toBeNull()
    rerender(<DetailCodeFields draft={draft()} set={vi.fn()} show={() => true} />)
    expect(container.querySelector('p.hint')).toBeNull()
  })
})
