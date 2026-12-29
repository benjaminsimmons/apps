// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TextStore } from '../src/shared/storage.ts'
import { parseHash } from '../src/shared/router.ts'
import { DATA_FILE } from '../src/planner/persist.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { BUILDER } from '../src/builder/builder.tsx'
import { PlannerApp } from '../src/planner/PlannerApp.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('App Builder: sprint review', () => {
  it('sprint-review ("Planner: a sprint review page for a Focus plan"): the address opens the plan\'s review, and a release note written there is saved', async () => {
    const d = sampleData([sampleTask('a', 'tasks', { title: 'Sort shed', focusId: 'p1', done: true, completedAt: '2027-03-02T09:00:00.000Z', releaseNote: 'The shed has shelves.' })])
    d.settings = { extras: true }
    d.plans = [{ id: 'p1', name: 'Spring clean', goal: '', start: '2027-03-01', end: '2027-03-14', finished: true, carried: [], updatedAt: '2027-03-01T00:00:00.000Z' }]
    const text = exportJson(d)
    let saved = ''
    const store: TextStore = {
      kind: 'browser', label: 'This browser',
      read: async (name: string) => (name === DATA_FILE ? (saved === '' ? text : saved) : null),
      write: async (name: string, written: string) => { if (name === DATA_FILE) saved = written },
    }
    const { container } = render(<PlannerApp parts={BUILDER} store={store} route={parseHash('#/builder/sprint-review/p1')} appUrl="https://example.test/" canUseFolder={false}
      onUseBrowser={vi.fn()} onUseFolder={vi.fn()} onUseDrive={null} geminiKey="" onGeminiKey={vi.fn()} go={vi.fn()}
      fetchFn={async () => { throw new Error('no network in tests') }} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Sprint review: Spring clean' })).toBeTruthy()
    expect(container.querySelector('p.note')?.textContent).toBe('The shed has shelves.')
    const box = screen.getByLabelText('Release note: Sort shed')
    await userEvent.clear(box)
    await userEvent.type(box, 'Shelves are up.')
    await userEvent.click(screen.getByRole('button', { name: 'Save release note: Sort shed' }))
    await waitFor(() => expect(parseJson(saved).tasks[0].releaseNote).toBe('Shelves are up.'))
  })
})
