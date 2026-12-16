import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prepare, runCalls, summary, writeClaudeCopy, type Call } from '../scripts/planner_edit.ts'
import { emptyData } from '../src/planner/lists.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { setExtras } from '../src/planner/focus.ts'

const NOW = new Date('2027-01-04T09:00:00Z')
const LATER = new Date('2027-01-04T09:05:00Z')
let counter = 0
const newId = () => `id-${++counter}`

function tempFile(text: string, name: string): string {
  const path = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), name)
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

  it('prepare-merges-yours: your newer change and Claude\'s own work both reach the draft', () => {
    const base = runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Shared task'] }], NOW, newId)
    const claudeText = exportJson(runCalls(base, [{ call: 'addTask', args: ['list', null, 'Claude added this'] }], NOW, newId))
    const yoursText = exportJson(runCalls(base, [{ call: 'save', args: [{ task: 'Shared task' }, { notes: 'edited on the iPhone' }] }], LATER, newId))
    const draft = parseJson(prepare(yoursText, claudeText, [{ call: 'addTask', args: ['list', null, 'And this'] }], LATER, newId))
    expect(draft.tasks.map(t => t.title).sort()).toEqual(['And this', 'Claude added this', 'Shared task'])
    expect(draft.tasks.find(t => t.title === 'Shared task')?.notes).toBe('edited on the iPhone')
  })

  it('prepare-first-time: with no copy of Claude\'s yet, the draft starts from your file', () => {
    const yoursText = exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Yours'] }], NOW, newId))
    const draft = parseJson(prepare(yoursText, null, [], NOW, newId))
    expect(draft.tasks.map(t => t.title)).toEqual(['Yours'])
  })

  it('keeps-own-fields: fields Planner does not know survive the draft', () => {
    const raw = JSON.parse(exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Mine'] }], NOW, newId)))
    raw.tasks[0].sheetNumber = 341
    const draft = JSON.parse(prepare(JSON.stringify(raw), null, [{ call: 'save', args: [{ task: 'Mine' }, { notes: 'edited' }] }], LATER, newId))
    expect(draft.tasks[0]).toMatchObject({ sheetNumber: 341, notes: 'edited' })
  })

  it('unreadable-yours: a file of yours that Planner cannot read stops the run', () => {
    expect(() => prepare('{ not json', null, [], NOW, newId)).toThrow()
  })

  it('write-in-place: the draft replaces the text of Claude\'s file without replacing the file itself', () => {
    const path = tempFile(exportJson(start()), 'test-a@b.com-planner-claude.json')
    const before = statSync(path).ino
    const draft = exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'x'] }], NOW, newId))
    writeClaudeCopy(path, draft)
    expect(readFileSync(path, 'utf8')).toBe(draft)
    expect(statSync(path).ino).toBe(before)
    expect(readdirSync(dirname(path))).toEqual(['test-a@b.com-planner-claude.json'])
  })

  it('write-only-claude: writing to any file but Claude\'s copy is refused, and the file is untouched', () => {
    for (const name of ['test-a@b.com-planner.json', 'planner.json', 'notes.json']) {
      const path = tempFile('original', name)
      expect(() => writeClaudeCopy(path, 'new')).toThrow(/only Claude's copy/)
      expect(readFileSync(path, 'utf8')).toBe('original')
    }
    const missing = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), 'planner-claude.json')
    expect(() => writeClaudeCopy(missing, 'new')).toThrow(/Let Claude edit/)
    expect(existsSync(missing)).toBe(false)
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
