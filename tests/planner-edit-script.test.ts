import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { COPY_ONLY } from '../src/planner/agentCopies.ts'
import { copyLabel, prepare, prepareFiles, runCalls, summary, writeClaudeCopy, writeFiles, type Call } from '../scripts/planner_edit.ts'
import { emptyData } from '../src/planner/lists.ts'
import { exportJson, parseJson } from '../src/planner/transfer.ts'
import { setExtras } from '../src/planner/focus.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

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

  it('custom-fields: values are set by field name, and the summary names them', () => {
    const at = '2027-03-01T00:00:00.000Z'
    const d = runCalls({ ...sampleData([sampleTask('a', 'tasks', { title: 'Paint' })]), fields: [{ id: 'old', name: 'Old', type: 'text', deleted: true, updatedAt: at }] }, [
      { call: 'addField', args: ['Shop', 'choice', ['Acme']] }, { call: 'addField', args: ['Plan', 'text'] },
      { call: 'save', args: [{ task: 'Paint' }, { custom: { Shop: 'Acme' } }] }, { call: 'save', args: [{ task: 'Paint' }, { custom: { Plan: 'B' } }] },
      { call: 'editField', args: [{ field: 'Plan' }, { name: 'Way' }] },
    ], new Date(at))
    expect(Object.values(d.tasks[0].custom ?? {})).toEqual(['Acme', 'B'])
    expect(summary(d).fields.map((f) => [f.name, f.type, f.options])).toEqual([['Shop', 'choice', ['Acme']], ['Way', 'text', undefined]])
    expect(summary(d).lists[0].tasks[0].custom).toEqual({ Shop: 'Acme', Way: 'B' })
    expect(() => runCalls(d, [{ call: 'save', args: [{ task: 'Paint' }, { custom: { Nope: 1 } }] }], new Date(at))).toThrow('no field "Nope"')
  })
  it('edit-tasks: one change is made to several tasks named by title', () => {
    const d = runCalls(sampleData([sampleTask('a', 'tasks', { title: 'Paint' }), sampleTask('b', 'shop', { title: 'Sand' }), sampleTask('c', 'shop', { title: 'Rest' })]),
      [{ call: 'editTasks', args: [[{ task: 'Paint' }, { task: 'Sand' }], { priority: 'low' }] }], new Date('2027-03-01T00:00:00.000Z'))
    expect(d.tasks.map((t) => t.priority)).toEqual(['low', 'low', ''])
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
      expect(() => writeClaudeCopy(path, 'new')).toThrow(/only an agent's copy/)
      expect(readFileSync(path, 'utf8')).toBe('original')
    }
    const missing = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), 'planner-claude.json')
    expect(() => writeClaudeCopy(missing, 'new')).toThrow(/Let <agent> edit/)
    expect(existsSync(missing)).toBe(false)
  })

  it('write-cloud: the first write makes the cloud session\'s copy, which Planner never makes; a later one rewrites it', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), 'planner-cloud.json')
    writeClaudeCopy(path, exportJson(start()))
    expect(readFileSync(path, 'utf8')).toBe(exportJson(start()))
    const draft = exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'x'] }], NOW, newId))
    writeClaudeCopy(path, draft)
    expect(readFileSync(path, 'utf8')).toBe(draft)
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

  describe('the change check and backups, so a write is safe without relying on Claude', () => {
    const setUp = () => {
      const dir = mkdtempSync(join(tmpdir(), 'planner-edit-'))
      const yours = join(dir, 'planner.json')
      const claude = join(dir, 'planner-claude.json')
      const calls = join(dir, 'calls.json')
      const draft = join(dir, 'draft.json')
      writeFileSync(yours, exportJson(start()))
      writeFileSync(claude, exportJson(start()))
      writeFileSync(calls, JSON.stringify([{ call: 'addTask', args: ['list', null, 'New'] }]))
      utimesSync(yours, NOW, NOW)
      return { dir, yours, claude, calls, draft, backups: join(dir, 'backups') }
    }

    it('agent-copy: a task that so far exists only in another agent\'s copy beside Claude\'s is found and changed', () => {
      const f = setUp()
      const qwen = runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Built by Qwen'] }], NOW, newId)
      writeFileSync(join(f.dir, 'planner-qwen.json'), exportJson(qwen))
      writeFileSync(f.calls, JSON.stringify([{ call: 'save', args: [{ task: 'Built by Qwen' }, { notes: 'Seen by Claude.' }] }]))
      prepareFiles(f.yours, f.claude, f.calls, f.draft, {})
      writeFiles(f.draft, f.claude, { backupDir: f.backups })
      expect(parseJson(readFileSync(f.claude, 'utf8')).tasks.map(t => [t.title, t.notes])).toEqual([['Built by Qwen', 'Seen by Claude.']])
    })

    it('folder-unchanged: in folder mode, write goes ahead when your file has not changed since prepare', () => {
      const f = setUp()
      prepareFiles(f.yours, f.claude, f.calls, f.draft, {})
      writeFiles(f.draft, f.claude, { backupDir: f.backups })
      expect(parseJson(readFileSync(f.claude, 'utf8')).tasks.map(t => t.title)).toEqual(['New'])
    })

    it('folder-changed: in folder mode, write refuses when your file changed after prepare, and Claude\'s copy is untouched', () => {
      const f = setUp()
      prepareFiles(f.yours, f.claude, f.calls, f.draft, {})
      utimesSync(f.yours, LATER, LATER)
      const before = readFileSync(f.claude, 'utf8')
      expect(() => writeFiles(f.draft, f.claude, { backupDir: f.backups })).toThrow(/changed since prepare/)
      expect(readFileSync(f.claude, 'utf8')).toBe(before)
    })

    it('drive-times: in Drive mode the times come from the Drive connector; a different time, or none, refuses', () => {
      const f = setUp()
      prepareFiles(f.yours, f.claude, f.calls, f.draft, { yoursTime: '2026-12-16T22:04:09.209Z' })
      expect(() => writeFiles(f.draft, f.claude, { backupDir: f.backups, yoursTime: '2026-12-16T22:10:00.000Z' })).toThrow(/changed since prepare/)
      expect(() => writeFiles(f.draft, f.claude, { backupDir: f.backups })).toThrow(/--yours-time/)
      writeFiles(f.draft, f.claude, { backupDir: f.backups, yoursTime: '2026-12-16T22:04:09.209Z' })
      expect(parseJson(readFileSync(f.claude, 'utf8')).tasks.map(t => t.title)).toEqual(['New'])
    })

    it('no-check: a draft without the record prepare makes is refused', () => {
      const f = setUp()
      writeFileSync(f.draft, exportJson(start()))
      expect(() => writeFiles(f.draft, f.claude, { backupDir: f.backups })).toThrow(/prepare/)
    })

    it('backup-kept: each write first saves Claude\'s previous copy, and only the newest ten backups are kept', () => {
      const f = setUp()
      const first = readFileSync(f.claude, 'utf8')
      for (let i = 0; i < 12; i++) {
        prepareFiles(f.yours, f.claude, f.calls, f.draft, {})
        writeFiles(f.draft, f.claude, { backupDir: f.backups, now: new Date(NOW.getTime() + i * 1000) })
        if (i === 0) {
          const [only] = readdirSync(f.backups)
          expect(readFileSync(join(f.backups, only), 'utf8')).toBe(first)
        }
      }
      const kept = readdirSync(f.backups).sort()
      expect(kept).toHaveLength(10)
      expect(kept.every(n => n.startsWith('planner-claude-') && n.endsWith('.json'))).toBe(true)
      expect(kept[0]).toContain('09-00-02')
    })

    it.each(['qwen', 'gemini'])('backup-agent: a write to %s\'s copy first saves its previous copy, and keeps only the newest ten', (agent) => {
      const f = setUp()
      const copy = join(f.dir, `test-planner-${agent}.json`)
      writeFileSync(copy, exportJson(start()))
      const first = readFileSync(copy, 'utf8')
      for (let i = 0; i < 12; i++) {
        prepareFiles(f.yours, copy, f.calls, f.draft, {})
        writeFiles(f.draft, copy, { backupDir: f.backups, now: new Date(NOW.getTime() + i * 1000) })
        if (i === 0) {
          const [only] = readdirSync(f.backups)
          expect(readFileSync(join(f.backups, only), 'utf8')).toBe(first)
        }
      }
      const kept = readdirSync(f.backups).sort()
      expect(kept).toHaveLength(10)
      expect(kept.every(n => n.startsWith(`planner-${agent}-`) && n.endsWith('.json'))).toBe(true)
      expect(kept[0]).toContain('09-00-02')
    })

    it('backup-separate: each copy keeps its own ten, so many Qwen writes never push out Claude\'s backups', () => {
      const f = setUp()
      const qwen = join(f.dir, 'test-planner-qwen.json')
      writeFileSync(qwen, exportJson(start()))
      prepareFiles(f.yours, f.claude, f.calls, f.draft, {})
      writeFiles(f.draft, f.claude, { backupDir: f.backups, now: NOW })
      for (let i = 1; i <= 12; i++) {
        prepareFiles(f.yours, qwen, f.calls, f.draft, {})
        writeFiles(f.draft, qwen, { backupDir: f.backups, now: new Date(NOW.getTime() + i * 1000) })
      }
      const kept = readdirSync(f.backups)
      expect(kept.filter(n => n.startsWith('planner-claude-'))).toHaveLength(1)
      expect(kept.filter(n => n.startsWith('planner-qwen-'))).toHaveLength(10)
    })
  })

  it('one-file: npm run edit-tool makes one file that runs on plain Node, with no repository beside it', () => {
    const out = join(mkdtempSync(join(tmpdir(), 'planner-edit-')), 'planner-edit.mjs')
    execFileSync('npx', ['rolldown', 'scripts/planner_edit.ts', '--platform', 'node', '--format', 'esm', '--file', out], { stdio: 'pipe' })
    const yours = tempFile(exportJson(runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Packed'] }], NOW, newId)), 'planner.json')
    const run = spawnSync(process.execPath, [out, 'show', yours], { cwd: tmpdir(), encoding: 'utf8' })
    expect(run.status).toBe(0)
    expect(JSON.parse(run.stdout).lists[0].tasks.map((x: { title: string }) => x.title)).toEqual(['Packed'])
  }, 30000)
})

describe("Claude's tool and proposals (\"Let Claude propose a change to settings, layouts or saved searches, which you accept in the app\")", () => {
  it('propose: Claude proposes a setting, a layout change and a search by name; nothing else changes, and show lists them', () => {
    const base = runCalls(start(), [{ call: 'addLayout', args: ['Checklist'] }], NOW, newId)
    const calls: Call[] = [
      { call: 'propose', args: [{ kind: 'setting', setting: 'moveButtons', value: true }, 'For people who cannot drag.'] },
      { call: 'propose', args: [{ kind: 'layout', name: 'Checklist', fields: ['notes', 'steps'], layoutId: { layout: 'Checklist' } }, ''] },
      { call: 'propose', args: [{ kind: 'search', name: 'Late', done: 'open', groups: [] }, 'You asked for a late list.'] },
    ]
    const d = runCalls(base, calls, NOW, newId)
    expect(d.settings).toEqual(base.settings)
    expect(d.searches ?? []).toEqual([])
    expect(summary(d).proposals.map((p) => p.proposal)).toEqual([
      'Turn the Move up and Move down buttons on.',
      'Change the task layout "Checklist", showing Notes, Steps.',
      'Save the search "Late", with no conditions.',
    ])
    expect(summary(d).layouts.map((l) => l.name)).toEqual(['Checklist'])
    expect(summary(d).settings).toEqual({ extras: true, moveButtons: false, repo: null })
  })

  it('propose-by: show prints by: "gemini" on a waiting proposal Gemini made, and nothing on Claude\'s own', async () => {
    const { addProposal } = await import('../src/planner/proposals.ts')
    const mine = runCalls(start(), [{ call: 'propose', args: [{ kind: 'setting', setting: 'moveButtons', value: true }, 'Mine.'] }], NOW, newId)
    const both = addProposal(mine, { kind: 'setting', setting: 'extras', value: false }, 'Gemini thought so.', 'g1', NOW, 'gemini')
    expect(summary(both).proposals.map((p) => [p.why, p.by])).toEqual([['Mine.', undefined], ['Gemini thought so.', 'gemini']])
    expect(JSON.stringify(summary(both))).toContain('"by":"gemini"')
  })

  it('propose-refused: a proposal that could not be accepted fails the call, so nothing is written', () => {
    expect(() => runCalls(start(), [{ call: 'propose', args: [{ kind: 'layout', name: '', fields: [] }, ''] }], NOW, newId)).toThrow('call 1 (propose): Give the layout a name.')
    expect(() => runCalls(start(), [{ call: 'propose', args: [{ kind: 'setting', setting: 'theme', value: 'dark' }, ''] }], NOW, newId)).toThrow('Claude can propose a change to a setting')
  })
})

describe('Claude\'s tool and screenshots ("Planner: show Claude\'s screenshots on a task")', () => {
  it('attach-image: attachImage reads a PNG from a path and adds it to the task with its caption; a missing file stops the run', () => {
    const dir = mkdtempSync(join(tmpdir(), 'planner-edit-'))
    const shot = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108020000009077' + '53de0000000c4944415408d763f8cfc0000003010100c9fe92ef0000000049454e44ae426082', 'hex')
    writeFileSync(join(dir, 'after.png'), shot)
    const data = runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Fix the menu'] },
      { call: 'attachImage', args: [{ task: 'Fix the menu' }, join(dir, 'after.png'), 'After the fix'] }], NOW, newId)
    const [image] = data.tasks[0].attachments ?? []
    expect([image.kind, image.caption, image.at, image.data]).toEqual(['image', 'After the fix', NOW.toISOString(), 'data:image/png;base64,' + shot.toString('base64')])
    expect(() => runCalls(data, [{ call: 'attachImage', args: [{ task: 'Fix the menu' }, join(dir, 'gone.png'), 'x'] }], NOW, newId))
      .toThrow('call 1 (attachImage): no image at ' + join(dir, 'gone.png'))
  })
  it('copy-only: a draft never carries Ben\'s decisions, write refuses a draft that does, and another agent\'s copy may be written', () => {
    const decided = start()
    decided.tasks.push({ ...decided.tasks[0] ?? {}, id: 'dd', listId: decided.lists[0].id, title: 'Decided', updatedAt: NOW.toISOString(),
      decisions: [{ documentType: 'plan', round: 1, answer: 'approve', fingerprint: 'f', at: NOW.toISOString() }] } as never)
    const draft = prepare(exportJson(decided), null, [], NOW, newId)
    expect(draft).toContain('"title": "Decided"')
    expect(draft).not.toContain('decisions')
    const path = tempFile(exportJson(start()), 'test-a@b.com-planner-qwen.json')
    expect(() => writeClaudeCopy(path, exportJson(decided))).toThrow(COPY_ONLY)
    writeClaudeCopy(path, draft)
    expect(readFileSync(path, 'utf8')).toBe(draft)
  })
  it('no-decisions: a call that makes a decision is refused, so Claude never approves its own work', () => {
    const d = start()
    const withTask = runCalls(d, [{ call: 'addTask', args: ['list', null, 'x'] }], NOW, newId)
    const id = withTask.tasks[0].id
    const reviewed = runCalls(withTask, [{ call: 'submitDocument', args: [id, 'build review', '## Summary\nReview\n## Recommendation\nApprove\n## Check before you answer\nNone.\n## What was built\n- x\n## Details\nNone.', 'gemini'] }], NOW, newId)
    expect(() => prepare(exportJson(reviewed), null, [{ call: 'decide', args: [id, 'build review', 'approve', []] }], NOW, newId)).toThrow(COPY_ONLY)
  })
  it('set-work: the runner saves a work order with setWork, naming the task by its title, and the draft carries it', () => {
    const withTask = runCalls(start(), [{ call: 'addTask', args: ['list', null, 'Add the Agents page'] }], NOW, newId)
    const w = { roles: { build: 'qwen' }, steps: [{ role: 'build', agent: 'qwen', attempts: 1, minutes: 9, result: 'passed', at: NOW.toISOString() }],
      checks: [], cost: { claudeTokens: 0, geminiTokens: 0, qwenMinutes: 9 }, documents: [] }
    const draft = parseJson(prepare(exportJson(withTask), null, [{ call: 'setWork', args: [{ task: 'Add the Agents page' }, w] }], NOW, newId))
    expect(draft.tasks.find((t) => t.title === 'Add the Agents page')?.work).toEqual(w)
    expect(() => prepare(exportJson(withTask), null, [{ call: 'setWork', args: [{ task: 'Add the Agents page' }, { ...w, decisions: [] }] }], NOW, newId)).toThrow(/only Planner writes them/)
  })
})

describe('scripts/planner_edit.ts names the agent copy it wrote ("Build queue: the runner finds agent copies by their Drive names")', () => {
  it('names the copy it wrote, by the agent whose copy it is, in Drive names too', () => {
    expect(copyLabel('/x/test-planner-qwen.json')).toBe("Qwen's copy")
    expect(copyLabel('/x/test-ben@example.com-planner-claude.json')).toBe("Claude's copy")
    expect(copyLabel('planner-gemini.json')).toBe("Gemini's copy")
  })

  it('says which copy the write command wrote', () => {
    const f = { yours: tempFile(exportJson(start()), 'planner.json'), qwen: '', calls: '', draft: '' }
    const dir = dirname(f.yours)
    f.qwen = join(dir, 'test-planner-qwen.json')
    writeFileSync(f.qwen, exportJson(start()))   // Planner made it when Ben pressed Let Qwen edit
    f.calls = join(dir, 'calls.json')
    f.draft = join(dir, 'draft.json')
    writeFileSync(f.calls, '[]')
    const run = (...a: string[]) => execFileSync('node', ['--experimental-strip-types', 'scripts/planner_edit.ts', ...a], { encoding: 'utf8', stdio: 'pipe' })
    run('prepare', f.yours, f.qwen, f.calls, f.draft)
    expect(run('write', f.draft, f.qwen, '--backup-dir', join(dir, 'backups'))).toContain("wrote Qwen's copy: " + f.qwen)
  })
})
