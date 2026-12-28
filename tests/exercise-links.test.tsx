// @vitest-environment jsdom
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseLinks } from '../src/exercise/ExerciseLinks.tsx'
import { ExerciseTools } from '../src/exercise/ExerciseTools.tsx'
import { LinkFields } from '../src/exercise/LinkFields.tsx'
import { addExercise, updateExercise } from '../src/exercise/library.ts'
import { checkLinks, LINK_BAD, LINK_NAME_LONG, linksOf, LINKS_MANY, linkText } from '../src/exercise/links.ts'
import { sendData } from '../src/exercise/send.ts'
import { exportJson, parseJson } from '../src/exercise/transfer.ts'
import type { Exercise, ExerciseLink } from '../src/exercise/types.ts'
import { TodayView } from '../src/exercise/TodayView.tsx'
import { liveTypes, todayItems } from '../src/exercise/views.ts'
import { NOW, sampleData, sampleExercises, samplePlan } from './exercise-fixtures.ts'

const squat = (extra: Partial<Exercise> = {}): Exercise => ({ ...sampleExercises()[0], ...extra })
const input = { name: 'Lunge', typeId: 'reps', howTo: '' }

describe('exercise links', () => {
  it('a typed address is checked and written in full, and a blank row is left out', () => {
    expect(checkLinks([{ url: ' example.com/squat ', name: ' How to ' }, { url: '', name: '' }, { url: 'http://example.org' }]))
      .toEqual([{ name: 'How to', url: 'https://example.com/squat' }, { url: 'http://example.org' }])
  })
  it('anything that is not a web address is refused', () => {
    for (const url of ['javascript:alert(1)', 'file:///etc/hosts', 'data:text/html,x', 'claude://new', 'two words', '', 'https://']) {
      expect(() => checkLinks([{ name: 'A', url }]), url).toThrow(LINK_BAD)
    }
    expect(() => checkLinks([{ name: 'a'.repeat(101), url: 'example.com' }])).toThrow(LINK_NAME_LONG)
    expect(() => checkLinks(Array.from({ length: 21 }, () => ({ url: 'example.com' })))).toThrow(LINKS_MANY)
  })
  it('an older video address still shows, and an unsafe address in a file never does', () => {
    expect(linksOf(squat())).toEqual([])
    expect(linksOf(squat({ videoUrl: 'https://example.test/v' }))).toEqual([{ name: 'Video', url: 'https://example.test/v' }])
    expect(linksOf(squat({ videoUrl: 'javascript:alert(1)' }))).toEqual([])
    expect(linksOf(squat({ links: [{ url: 'javascript:alert(1)' }, { url: 'https://example.test' }] }))).toEqual([{ url: 'https://example.test' }])
    expect(linksOf(squat({ links: [], videoUrl: 'https://example.test/v' }))).toEqual([])
  })
  it('a link with no name shows its website', () => {
    expect(linkText({ url: 'https://www.example.com/a/b' })).toBe('example.com')
    expect(linkText({ url: 'https://www.example.com', name: 'How to' })).toBe('How to')
  })
  it('links are saved with an exercise, kept by a change that does not mention them, and removed when emptied', () => {
    const added = addExercise(sampleData(), { ...input, links: [{ url: 'example.com' }] }, NOW, 'lunge')
    expect(added.exercises.at(-1)?.links).toEqual([{ url: 'https://example.com' }])
    const renamed = updateExercise(added, 'lunge', { ...input, name: 'Side lunge' }, NOW)
    expect(renamed.exercises.at(-1)?.links).toEqual([{ url: 'https://example.com' }])
    const emptied = updateExercise(renamed, 'lunge', { ...input, links: [] }, NOW)
    expect('links' in (emptied.exercises.at(-1) ?? {})).toBe(false)
    expect('links' in (addExercise(sampleData(), input, NOW, 'lunge').exercises.at(-1) ?? {})).toBe(false)
  })
  it('saving the links of an exercise with an older video address moves it across', () => {
    const data = sampleData()
    data.exercises[0] = squat({ videoUrl: 'https://example.test/v', notes: 'Slow.' })
    const saved = updateExercise(data, 'squat', { ...input, links: linksOf(data.exercises[0]) }, NOW).exercises[0]
    expect(saved).toMatchObject({ links: [{ name: 'Video', url: 'https://example.test/v' }], notes: 'Slow.' })
    expect('videoUrl' in saved).toBe(false)
  })
  it('links travel in a backup and in a plan sent to someone', () => {
    const data = sampleData()
    data.exercises[0] = squat({ links: [{ name: 'How to', url: 'https://example.test/a' }] })
    expect(parseJson(exportJson(data)).exercises[0].links).toEqual(data.exercises[0].links)
    const sent = sendData(data, { exerciseIds: [], planIds: [samplePlan().id] })
    expect(sent.exercises.find((e) => e.id === 'squat')?.links).toEqual(data.exercises[0].links)
  })
  it('each link is a button that opens a new tab, told apart by its exercise', () => {
    const { container, rerender } = render(<ExerciseLinks exercise={squat({ links: [{ name: 'How to', url: 'https://example.test/a' }] })} />)
    const link = screen.getByRole('link', { name: 'How to, for Chair squat (opens in a new tab)' })
    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['https://example.test/a', '_blank', 'noopener noreferrer'])
    rerender(<ExerciseLinks exercise={squat()} />)
    expect(container.innerHTML).toBe('')
  })
  it('an exercise planned for today shows its links on the Today page', () => {
    const data = sampleData()
    data.exercises = data.exercises.map((e) => ({ ...e, links: [{ name: 'How to', url: 'https://example.test/' + e.id }] }))
    const items = todayItems(data, '2027-01-04')
    render(<TodayView today="2027-01-04" items={items} planInUse={true} onLog={() => true} />)
    expect(items.length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /^How to, for / }).map((a) => a.getAttribute('href'))).toEqual(items.map((t) => 'https://example.test/' + t.exercise.id))
  })
  it('links can be added, renamed and removed in the form', async () => {
    let now: ExerciseLink[] = []
    function Form() {
      const [links, setLinks] = useState<ExerciseLink[]>([])
      now = links
      return <LinkFields idPrefix="x" links={links} onChange={setLinks} />
    }
    render(<Form />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a link' }))
    await userEvent.type(screen.getByLabelText('Web address 1'), 'example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Add a link' }))
    await userEvent.type(screen.getByLabelText('Web address 2'), 'example.org')
    await userEvent.type(screen.getByLabelText('Name 2 (optional)'), 'Two')
    expect(now).toEqual([{ url: 'example.com' }, { url: 'example.org', name: 'Two' }])
    await userEvent.click(screen.getByRole('button', { name: 'Remove link 1' }))
    expect(now).toEqual([{ url: 'example.org', name: 'Two' }])
  })
  it('changing an exercise starts with the links it has', async () => {
    const onSave = vi.fn((): boolean => true)
    render(<ExerciseTools exercise={squat({ videoUrl: 'https://example.test/v' })} types={liveTypes(sampleData())} onSave={onSave} onDelete={vi.fn()} writeHowTo={null} />)
    await userEvent.click(screen.getByText('Change this exercise'))
    expect((screen.getByLabelText('Web address 1') as HTMLInputElement).value).toBe('https://example.test/v')
    await userEvent.click(screen.getByRole('button', { name: 'Remove link 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ links: [] }))
  })
})
