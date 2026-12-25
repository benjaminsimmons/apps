// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { newlyWaiting, noticeText, useWaitingNotice, waitingItems, type NoticeEnv, type WaitingItem } from '../src/planner/waitingNotice.ts'
import type { PlannerData, Task } from '../src/planner/types.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'
import { onTestTask, reviewedTask } from './planner-work-fixtures.ts'
import { doc } from './planner-work-fixtures.ts'
import { setCoding } from '../src/planner/codingSetting.ts'

// "Planner: notify me when something new is waiting for me, while Planner is open".
function task(id: string, title: string, waiting: Task['waiting'], extra: Partial<Task> = {}): Task {
  return sampleTask(id, 'tasks', { title, waiting, ...extra })
}
function data(tasks: Task[]): PlannerData { return sampleData(tasks) }

function env(permission: NotificationPermission = 'granted') {
  const shown: { title: string, body: string }[] = []
  const badges: number[] = []
  const e: NoticeEnv = { permission: () => permission, notify: (title, body) => { shown.push({ title, body }) }, badge: (n) => { badges.push(n) } }
  return { e, shown, badges }
}

describe('newlyWaiting', () => {
  it('gives the waiting tasks not seen before, plans first, and none of the done or deleted ones', () => {
    const d = data([task('a', 'Old plan', 'plan'), task('b', 'New build', 'build'), task('c', 'New plan', 'plan'),
      task('d', 'Done', 'build', { done: true }), task('e', 'Gone', 'build', { deleted: true }), task('f', 'Nothing', undefined)])
    expect(newlyWaiting(new Set(['a:plan']), d).map((t) => t.title)).toEqual(['New plan', 'New build'])
  })
})

describe('noticeText', () => {
  it('names one task by what it waits for, and counts more than one', () => {
    const shed: WaitingItem = { key: 'a', label: 'Plan to approve', title: 'Shed' }
    expect(noticeText([shed])).toEqual({ title: 'Waiting for you in Planner', body: 'Plan to approve: Shed' })
    expect(noticeText([shed, { key: 'b', label: 'Build to check', title: 'Fence' }]))
      .toEqual({ title: 'Waiting for you in Planner', body: '2 new: Plan to approve: Shed; Build to check: Fence' })
  })
})

describe('useWaitingNotice', () => {
  it('is quiet for a reviewed build until it is on the test site, then notifies once ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early")', () => {
    const { e, shown } = env()
    const { rerender } = renderHook(({ d }) => { useWaitingNotice(d, true, e) }, { initialProps: { d: data([]) } })
    rerender({ d: data([reviewedTask()]) })
    expect(shown).toEqual([])
    rerender({ d: data([onTestTask()]) })
    rerender({ d: data([onTestTask()]) })
    expect(shown).toEqual([{ title: 'Waiting for you in Planner', body: 'Build to review: Add the Agents page' }])
  })

  it('stays quiet for what was waiting when Planner loaded, then notifies once for each new arrival and keeps the badge at the count', () => {
    const { e, shown, badges } = env()
    const first = data([task('a', 'Shed', 'plan')])
    const { rerender } = renderHook(({ d, loaded }) => { useWaitingNotice(d, loaded, e) }, { initialProps: { d: data([]), loaded: false } })
    rerender({ d: first, loaded: true })
    expect(shown).toEqual([])
    rerender({ d: data([task('a', 'Shed', 'plan'), task('b', 'Fence', 'build')]), loaded: true })
    rerender({ d: data([task('a', 'Shed', 'plan'), task('b', 'Fence', 'build')]), loaded: true })
    expect(shown).toEqual([{ title: 'Waiting for you in Planner', body: 'Build to check: Fence' }])
    rerender({ d: data([task('b', 'Fence', 'build')]), loaded: true })
    expect(badges.at(-1)).toBe(1)
    expect(badges.slice(0, 2)).toEqual([1, 2])
  })

  it('shows no notification unless the person has allowed them, but still keeps the badge', () => {
    const { e, shown, badges } = env('default')
    const { rerender } = renderHook(({ d }) => { useWaitingNotice(d, true, e) }, { initialProps: { d: data([]) } })
    rerender({ d: data([task('b', 'Fence', 'build')]) })
    expect(shown).toEqual([])
    expect(badges.at(-1)).toBe(1)
  })
})

describe('waitingItems', () => {
  it('lists a work order waiting for its build review once, as a build to review, keyed by its round', () => {
    const items = waitingItems(sampleData([onTestTask({ waiting: 'build' }), task('a', 'Shed', 'plan')]))
    expect(items.map((i) => i.label + ': ' + i.title)).toEqual(['Build to review: Add the Agents page', 'Plan to approve: Shed'])
    expect(items[0].key).toMatch(/^w:build review:\d+$/)
  })

  it('with Coding with AI off, the same task counts on its older waiting field instead', () => {
    const off = setCoding(sampleData([onTestTask({ waiting: 'build' })]), false, new Date('2027-03-06T09:00:00.000Z'))
    expect(waitingItems(off).map((i) => i.label)).toEqual(['Build to check'])
  })
  it('brief: a brief document labels Brief to approve', () => {
    const brief = '# Brief: a made-up change\n\n## Why\nBecause.\n\n## Done when\n- case one\n- case two'
    const t = reviewedTask()
    const briefTask = { ...t, work: { ...t.work!, documents: [doc('cards', 1, brief, 'claude')] } }
    const items = waitingItems(sampleData([briefTask]))
    expect(items.map((i) => i.label)).toEqual(['Brief to approve'])
  })
  it('cards: a cards document still labels Cards to approve', () => {
    const cards = '### File: spec/cards/thing.md\n````\n# Thing\n\n**File:** `src/thing.ts`\n\n## Purpose\nShows it.\n\n## Rules\n- **one**: one works.\n````'
    const t = reviewedTask()
    const cardsTask = { ...t, work: { ...t.work!, documents: [doc('cards', 1, cards, 'claude')] } }
    const items = waitingItems(sampleData([cardsTask]))
    expect(items.map((i) => i.label)).toEqual(['Cards to approve'])
  })
})
