import { describe, expect, it } from 'vitest'
import { hasWords, searchTasks } from '../src/planner/views.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('views: words in a task', () => {
  it('has-words: the title or notes hold the words, ignoring case and the spaces around them; blank words match every task', () => {
    const t = sampleTask('a', 'shop', { title: 'Buy MILK', notes: 'From the corner shop' })
    expect(hasWords(t, 'milk')).toBe(true)
    expect(hasWords(t, '  Corner ')).toBe(true)
    expect(hasWords(t, 'bread')).toBe(false)
    expect(hasWords(t, '')).toBe(true)
    expect(hasWords(t, '   ')).toBe(true)
  })
  it('search: searchTasks finds the tasks whose title or notes hold the words, and nothing for blank words', () => {
    const d = sampleData([sampleTask('a', 'shop', { title: 'Buy milk' }), sampleTask('b', 'tasks', { notes: 'milk run' }), sampleTask('c', 'tasks')])
    expect(searchTasks(d, ' MILK ').map((t) => t.id)).toEqual(['a', 'b'])
    expect(searchTasks(d, ' ')).toEqual([])
  })
})
