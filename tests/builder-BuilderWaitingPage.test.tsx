// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BuilderWaitingPage, type BuilderWaitingPageProps } from '../src/builder/BuilderWaitingPage.tsx'
import { setCoding } from '../src/planner/codingSetting.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask, work } from './planner-work-fixtures.ts'

const props = (data: BuilderWaitingPageProps['data']): BuilderWaitingPageProps => ({ data, onOpen: vi.fn(), onApproveMainRelease: vi.fn(() => true), onApprove: vi.fn(() => true), onAskForChanges: vi.fn(() => true) })

describe('BuilderWaitingPage', () => {
  it('work: a build on the test site shows once under Work to approve, even with the older waiting field set too ("Planner: a task shows once on Waiting for Ben")', () => {
    const { container } = render(<BuilderWaitingPage {...props(sampleData([onTestTask({ waiting: 'build' })]))} />)
    expect(screen.getByText('1 task is waiting for you.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Work to approve (1)' })).getByRole('article', { name: 'Add the Agents page' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /in Planner$/ })).toBeNull()
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('others: tasks with the Waiting for you field set are listed and counted here too ("Planner: Waiting for you moves to App Builder")', () => {
    render(<BuilderWaitingPage {...props(sampleData([sampleTask('a', 'tasks', { waiting: 'plan' }), onTestTask()]))} />)
    expect(screen.getByText('2 tasks are waiting for you.')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Plans to approve (1)' })).toBeTruthy()
  })
  it('main release ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): released tasks wait for one Approve', async () => {
    const done = sampleTask('r', 'tasks', { title: 'Released one', done: true, work: work({ checks: [{ name: 'released', passed: true, at: '2027-03-05T10:00:00.000Z', output: 'x' }] }) })
    const p = props(sampleData([done]))
    render(<BuilderWaitingPage {...p} />)
    expect(screen.getByText('A release to main is waiting for you.')).toBeTruthy()
    const region = screen.getByRole('region', { name: 'Release to main (1)' })
    await userEvent.click(within(region).getByRole('button', { name: 'Approve the release to main' }))
    expect(p.onApproveMainRelease).toHaveBeenCalledOnce()
  })
  it('coding-off: with Coding with AI off the page says so and links to Settings', () => {
    render(<BuilderWaitingPage {...props(setCoding(sampleData([onTestTask()]), false, new Date('2027-03-06T09:00:00.000Z')))} />)
    expect(screen.getByText(/^Coding with AI is off/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('href')).toBe('#/builder/settings')
    expect(screen.queryByRole('region', { name: /^Work to approve/ })).toBeNull()
  })
  it('coding-off: a task with the field set can still be answered', () => {
    render(<BuilderWaitingPage {...props(setCoding(sampleData([sampleTask('a', 'tasks', { title: 'Shed', waiting: 'plan' })]), false, new Date('2027-03-06T09:00:00.000Z')))} />)
    expect(screen.getByRole('button', { name: 'Approve: Shed' })).toBeTruthy()
  })
})
