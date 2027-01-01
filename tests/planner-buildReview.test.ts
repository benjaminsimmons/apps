import { describe, expect, it } from 'vitest'
import { checksText, currentWalkthrough, latestChecks, reviewParts, testBuild, tryIt } from '../src/planner/buildReview.ts'
import { doc, onTestTask, reviewedTask, step, work } from './planner-work-fixtures.ts'
import { sampleTask } from './planner-fixtures.ts'

const at = (time: string) => '2027-03-05T' + time + ':00.000Z'
const walked = (walkAt: string, extra: ReturnType<typeof step>[] = []) => {
  const t = reviewedTask()
  const walk = { ...doc('walkthrough', 1, 'Steps'), submittedAt: walkAt }
  return { ...t, work: { ...t.work!, steps: [step('build', 'qwen', 'passed', { at: at('10:00') }), ...extra], documents: [...t.work!.documents, walk] } }
}

describe('planner buildReview ("Planner: build reviews open as a short, structured page")', () => {
  it('parts: the summary, suggestion, points with their lines, and what was built', () => {
    expect(reviewParts('## Summary\nOne.\nTwo.\n\n## Recommendation\n**Send back**: it fails.\n### Check before you answer:\n1. First\n\n- Second\n## What was built\n- `a.ts`: a')).toEqual({
      asked: [], summary: 'One. Two.', suggests: 'send back', points: [{ line: 8, text: 'First' }, { line: 10, text: 'Second' }], built: ['`a.ts`: a'],
    })
  })
  it('asked ("Build queue: after a build is sent back, the new review and steps to try cover what was changed"): each point with its line, and whether it was done', () => {
    expect(reviewParts('## What you asked for\n- Done: a Remove button\n- **Not done:** bigger text, no room\n- something else\n## What changed\nX.\n## Summary\nOne.')?.asked).toEqual([
      { line: 2, text: 'a Remove button', done: true }, { line: 3, text: 'bigger text, no room', done: false }, { line: 4, text: 'something else', done: false },
    ])
  })
  it('missing: no Summary gives null; None. is no point; no Recommendation suggests nothing', () => {
    expect(reviewParts('# Build review\nIt works.')).toBeNull()
    expect(reviewParts('## Summary\nOne.\n## Check before you answer\n- None.')).toEqual({ asked: [], summary: 'One.', suggests: null, points: [], built: [] })
    expect(reviewParts('## Summary\nOne.\n## Recommendation\n**Recommendation:** wait')?.suggests).toBeNull()
  })
  it('try: the walkthrough splits into its three parts without the tester\'s own line; one without headings gives its lines as steps', () => {
    expect(tryIt('## What to open\nThe page.\n## What to do\n1. Press it.\n## What you should see\n- It opens.\n\nCards checked: a, b')).toEqual({ open: ['The page.'], steps: ['Press it.'], see: ['It opens.'], followed: [] })
    expect(tryIt('Open Settings.\n\n2. Press Agents.')).toEqual({ open: [], steps: ['Open Settings.', 'Press Agents.'], see: [], followed: [] })
  })
  it('screenshots ("Build queue: Gemini\'s test step runs the walkthrough on the real screens"): what Gemini followed, and only a Drive folder as the link', () => {
    const at = (link: string) => tryIt('## What to do\n1. Press it.\n\n## Screenshots\nGemini followed 1 of 1 lines.\n' + link)
    expect(at('https://drive.google.com/drive/folders/1Ab-c')).toMatchObject({ followed: ['Gemini followed 1 of 1 lines.'], shots: 'https://drive.google.com/drive/folders/1Ab-c' })
    expect(at('https://example.com/x').shots).toBeUndefined()
  })
  it('walkthrough: shown when written after the latest passing build or fix, even before the review, and never from an earlier build', () => {
    expect(currentWalkthrough(walked(at('10:01')))?.body).toBe('Steps')
    expect(currentWalkthrough(walked(at('09:00')))).toBeUndefined()
    expect(currentWalkthrough(walked(at('10:01'), [step('fix', 'claude', 'passed', { at: at('11:00') })]))).toBeUndefined()
    expect(currentWalkthrough(walked(at('10:01'), [step('fix', 'claude', 'failed', { at: at('11:00') })]))?.body).toBe('Steps')
  })
  it('current ("Planner: a build review shows only the checks of the build you are reviewing"): a failure from before the latest passing build does not count, and one since does', () => {
    const steps = [step('build', 'qwen', 'failed', { at: at('09:00') }), step('build', 'claude', 'passed', { at: at('11:00') })]
    const checks = [{ name: 'build all six cards', passed: false, at: at('09:00') }, { name: 'tests', passed: true, at: at('10:59') }, { name: 'on the test site', passed: false, at: at('12:00') }]
    expect(latestChecks(sampleTask('a', 'tasks', { work: work({ steps, checks }) })).map((c) => c.name)).toEqual(['tests', 'on the test site'])
  })
  it('checks: only the last result of each check counts, with a count of each', () => {
    const t = sampleTask('a', 'tasks', { work: work({ checks: [{ name: 'lint', passed: false, at: at('10:00') }, { name: 'types', passed: true, at: at('10:00') }, { name: 'lint', passed: true, at: at('11:00') }] }) })
    expect(latestChecks(t).map((c) => [c.name, c.passed])).toEqual([['lint', true], ['types', true]])
    expect([checksText(latestChecks(t)), checksText(t.work!.checks), checksText([])]).toEqual(['2 passed', '2 passed, 1 failed', 'none yet'])
  })
  it('test build: its number once the work is on the test site', () => {
    expect([testBuild(onTestTask()), testBuild(reviewedTask())]).toEqual(['2306', undefined])
  })
})
