import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { applyCalls, fileStore, runCalls, summary, type Call } from '../scripts/planner_edit.ts'
import { emptyData } from '../src/planner/lists.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { setExtras } from '../src/planner/focus.ts'
import type { TextStore } from '../src/shared/storage.ts'

const NOW = new Date('2027-01-04T09:00:00Z')
const LATER = new Date('2027-01-04T09:05:00Z')
let counter = 0
const newId = () => `id-${++counter}`

function tempFile(text: string): string {
  const path = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), 'test-planner.json')
  writeFileSync(path, text)
  return path
}

const start = () => setExtras(emptyData(NOW), true)

describe('scripts/planner_edit.ts, which lets Claude change the Planner file through the app code', () => {
  it('runs-actions: calls run through Planner actions, with lists and tasks named rather than by id', () => {
    const calls: Call[] = [
      { call: 'addList', args: ['Build and release'] },
      { call: 'addTask', args: ['list', { list: 'Build and release' }, 'Fix the queue'] },
      { call: 'save', args: [{ task: 'Fix the queue' }, { priority: 'high', notes: 'From the Sheet' }] },
    ]
    const data = runCalls(start(), calls, NOW, newId)
    const list = data.lists.find(l => l.name === 'Build and release')
    const task = data.tasks.find(t => t.title === 'Fix the queue')
    expect(list).toBeDefined()
    expect(task).toMatchObject({ listId: list?.id, priority: 'high', notes: 'From the Sheet' })
  })

  it('stops-on-error: a call the app refuses stops the run, naming the call and the app message', () => {
    const calls: Call[] = [{ call: 'addList', args: ['   '] }]
    expect(() => runCalls(start(), calls, NOW, newId)).toThrow(/call 1 \(addList\):/)
  })

  it('unknown-name: a list or task name that matches nothing, or more than one, is refused', () => {
    expect(() => runCalls(start(), [{ call: 'save', args: [{ task: 'Nothing' }, { notes: 'x' }] }], NOW, newId)).toThrow(/no task "Nothing"/)
    const two: Call[] = [
      { call: 'addTask', args: ['list', null, 'Same'] },
      { call: 'addTask', args: ['list', null, 'Same'] },
      { call: 'save', args: [{ task: 'Same' }, { notes: 'x' }] },
    ]
    expect(() => runCalls(start(), two, NOW, newId)).toThrow(/2 tasks "Same"/)
    expect(() => runCalls(start(), [{ call: 'nope', args: [] }], NOW, newId)).toThrow(/no action "nope"/)
  })

  it('keeps-their-changes: a change saved in the open app between the read and the write survives', async () => {
    const mine = start()
    let text: string | null = exportJson(mine)
    let reads = 0
    const store: TextStore = {
      kind: 'drive', label: 'test',
      async read() {
        reads += 1
        if (reads === 2) {   // Ben adds a task in the app while Claude works
          text = exportJson(runCalls(parseJson(text ?? ''), [{ call: 'addTask', args: ['list', null, 'Ben added this'] }], LATER, () => 'ben-1'))
        }
        return text
      },
      async write(_name, t) { text = t },
    }
    await applyCalls(store, [{ call: 'addTask', args: ['list', null, 'Claude added this'] }], NOW, newId)
    const titles = parseJson(text ?? '').tasks.map(t => t.title).sort()
    expect(titles).toEqual(['Ben added this', 'Claude added this'])
  })

  it('keeps-own-fields: fields Planner does not know stay in the file after a save', async () => {
    const raw = JSON.parse(exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Mine'] }], NOW, newId)))
    raw.tasks[0].sheetNumber = 341
    const path = tempFile(JSON.stringify(raw))
    await applyCalls(fileStore(path), [{ call: 'save', args: [{ task: 'Mine' }, { notes: 'edited' }] }], LATER, newId)
    const task = JSON.parse(readFileSync(path, 'utf8')).tasks[0]
    expect(task).toMatchObject({ sheetNumber: 341, notes: 'edited' })
  })

  it('unreadable-not-written: a file Planner cannot read is left exactly as it was', async () => {
    const path = tempFile('{ not json')
    await expect(applyCalls(fileStore(path), [{ call: 'addTask', args: ['list', null, 'x'] }], NOW, newId)).rejects.toThrow()
    expect(readFileSync(path, 'utf8')).toBe('{ not json')
  })

  it('whole-file-write: the file is written beside itself and renamed, so no temporary file is left', async () => {
    const path = tempFile(exportJson(start()))
    await applyCalls(fileStore(path), [{ call: 'addTask', args: ['list', null, 'x'] }], NOW, newId)
    expect(existsSync(path)).toBe(true)
    expect(readdirSync(join(path, '..'))).toEqual(['test-planner.json'])
  })

  it('show-summary: the summary names areas, lists with their open tasks in order, and plans, without deleted records', () => {
    const data = runCalls(start(), [
      { call: 'addArea', args: ['Apps'] },
      { call: 'addList', args: ['Planner'] },
      { call: 'listArea', args: [{ list: 'Planner' }, { area: 'Apps' }] },
      { call: 'addTask', args: ['list', { list: 'Planner' }, 'First'] },
      { call: 'addTask', args: ['list', { list: 'Planner' }, 'Gone'] },
      { call: 'remove', args: [{ task: 'Gone' }] },
    ], NOW, newId)
    const s = summary(data)
    const planner = s.lists.find(l => l.name === 'Planner')
    expect(planner).toMatchObject({ area: 'Apps' })
    expect(planner?.tasks.map(t => t.title)).toEqual(['First'])
    expect(s.areas.map(a => a.name)).toEqual(['Apps'])
  })
})
