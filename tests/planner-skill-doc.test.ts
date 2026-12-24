import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// "List the newer Focus plan actions in Claude's instructions": the skill Claude downloads
// must show every Focus plan action its tool can run, so Claude never guesses one.
const skill = readFileSync(new URL('../public/claude/SKILL.md', import.meta.url), 'utf8')

describe("Claude's Planner skill", () => {
  it.each(['addPlan', 'planDetails', 'planDates', 'finishPlan', 'reopenPlan'])('lists the Focus plan action %s as a call', (action) => {
    expect(skill).toContain('`' + action + '`, `[')
  })
})

describe("the skill's Focus plan calls, run through Claude's tool", () => {
  it('renames, re-dates, finishes and reopens a plan with the arguments the skill shows', async () => {
    const { runCalls } = await import('../scripts/planner_edit.ts')
    const { emptyData } = await import('../src/planner/lists.ts')
    const { setExtras } = await import('../src/planner/focus.ts')
    let n = 0
    const run = (calls: { call: string; args: unknown[] }[]) => runCalls(setExtras(emptyData(new Date('2027-01-04T09:00:00Z')), true), calls, new Date('2027-01-04T09:00:00Z'), () => `id-${++n}`)
    const base = [
      { call: 'addPlan', args: ['Spring', 'Tidy up', '2027-03-01', '2027-03-31'] },
      { call: 'planDetails', args: [{ plan: 'Spring' }, 'Spring clean', 'Tidy the house'] },
      { call: 'planDates', args: [{ plan: 'Spring clean' }, '2027-03-02', '2027-04-02'] },
      { call: 'finishPlan', args: [{ plan: 'Spring clean' }] },
    ]
    const finished = run(base).plans[0]
    expect([finished.name, finished.goal, finished.start, finished.end, finished.finished]).toEqual(['Spring clean', 'Tidy the house', '2027-03-02', '2027-04-02', true])
    expect(run([...base, { call: 'reopenPlan', args: [{ plan: 'Spring clean' }] }]).plans[0].finished).toBe(false)
  })
})

describe("Claude's Planner skill and proposals", () => {
  it('propose: shows a propose call for a setting, a task layout and a saved search, and leaves accepting to the person', () => {
    for (const kind of ['setting', 'layout', 'search']) expect(skill).toContain('`propose`, `[{"kind": "' + kind + '"')
    expect(skill).toContain('**Proposed\nchanges**')
    expect(skill).toContain('Never call `acceptProposal` or `dismissProposal`')
  })
})

describe('the planner-workflow skill shipped beside it', () => {
  it('workflow: public/claude/workflow/SKILL.md is the planner-workflow skill, so every release serves it ("Planner: publish the way of working with Claude in each release")', () => {
    const workflow = readFileSync(new URL('../public/claude/workflow/SKILL.md', import.meta.url), 'utf8')
    expect(workflow.startsWith('---\nname: planner-workflow\n')).toBe(true)
    expect(workflow).toContain('Makes its Planner changes\n  with planner-edit.')
  })
})

describe("Claude's Planner skill and screenshots (\"Planner: show Claude's screenshots on a task\")", () => {
  it('attach-image: shows the attachImage call with a task, a path and a caption, and the 80 KB limit', () => {
    expect(skill).toContain('`attachImage`, `[{"task": "<title>"}, "<path to png or jpg>", "<caption>"]`')
    expect(skill).toContain('80 KB')
  })
})

describe("Claude's Planner skill covers every action", () => {
  // "Planner: Claude's instructions file has a row for setWork": every action Claude's tool can run is either a call
  // in the table or named on the skill's line of actions left to the person, so none is missing or guessed.
  it('every Planner action has a row in the table or is named as left to the person', async () => {
    const { plannerActions } = await import('../src/planner/actions.ts')
    const leftLine = skill.split('\n').find((line) => line.startsWith('Left to the person')) ?? ''
    const missing = Object.keys(plannerActions(() => true, () => 'x')).filter((name) => !skill.includes('`' + name + '`, `[') && !leftLine.includes('`' + name + '`'))
    expect(missing).toEqual([])
  })
  it('setWork: shows the call that writes a runner\'s work order, steps only ever added to', () => {
    expect(skill).toContain('`setWork`, `[{"task": "<title>"}, ')
    expect(skill).toContain('only ever added to')
  })
})
