import { describe, expect, it } from 'vitest'
import { setExtras, setMoveButtons, setRepo, stampSettings, mergeSettings, restoreSettings, untouched } from '../src/planner/viewSettings.ts'
import { sampleData } from './planner-fixtures.ts'

describe('planner viewSettings', () => {
  it('both: each setting changes alone', () => {
    const d = setMoveButtons(setExtras(sampleData(), true), true)
    expect(d.settings).toMatchObject({ extras: true, moveButtons: true })
    expect(setExtras(d, false).settings).toMatchObject({ extras: false, moveButtons: true })
  })
  it('stamp: only the setting that changed records when, and no change records nothing', () => {
    const d = sampleData()
    const now = new Date('2027-03-01T00:00:00.000Z')
    expect(stampSettings(d, setExtras(d, true), now).settings.changed).toEqual({ extras: now.toISOString() })
    expect(stampSettings(d, d, now)).toBe(d)
    const same = setExtras(d, d.settings.extras)
    expect(stampSettings(d, same, now)).toBe(same)
  })
  it('merge-order: merging the same settings gives the same text, in whatever order they were set', () => {
    const now = new Date('2027-03-01T00:00:00.000Z')
    const a = stampSettings(sampleData(), setMoveButtons(setExtras(sampleData(), true), true), now).settings
    const stored = { changed: a.changed, moveButtons: true, extras: true }
    expect(JSON.stringify(mergeSettings(a, stored))).toBe(JSON.stringify(a))
  })
  it('repo: the repository is read as owner/name, has its own change time, and the newest wins a merge, a removal too', () => {
    // "Planner: link a task's spec cards and branch"
    const d = sampleData()
    const now = new Date('2027-03-01T00:00:00.000Z')
    const set = stampSettings(d, setRepo(d, 'https://github.com/octo/planner.git'), now)
    expect(set.settings).toEqual({ extras: false, repo: 'octo/planner', changed: { repo: now.toISOString() } })
    expect(() => setRepo(d, 'planner')).toThrow('Write the repository as owner/name, such as octo-org/planner, or paste its GitHub or Azure DevOps address.')
    const later = new Date('2027-03-02T00:00:00.000Z')
    const cleared = stampSettings(set, setRepo(set, '  '), later)
    expect('repo' in cleared.settings).toBe(false)
    expect(cleared.settings.changed).toEqual({ repo: later.toISOString() })
    expect('repo' in mergeSettings(cleared.settings, set.settings)).toBe(false)
    expect('repo' in mergeSettings(set.settings, cleared.settings)).toBe(false)
    expect(mergeSettings({ extras: false }, { extras: false, repo: 'a/b' }).repo).toBe('a/b')
  })
  it('repo-restore: a backup\'s repository comes back stamped with the restore time, and a set repository counts as a change', () => {
    // "Planner: link a task's spec cards and branch"
    const now = new Date('2027-06-01T00:00:00.000Z')
    const mine = { extras: false, repo: 'octo/mine', changed: { repo: '2027-05-01T00:00:00.000Z' } }
    expect(restoreSettings(mine, { extras: false, repo: 'octo/backup' }, now)).toEqual({ extras: false, repo: 'octo/backup', changed: { repo: now.toISOString() } })
    expect(untouched({ extras: false, repo: 'octo/planner' })).toBe(false)
    expect(untouched({ extras: false })).toBe(true)
  })
  it('azure-repo: an Azure DevOps address is saved as the repository', () => {
    // "Branch links for Azure DevOps"
    const set = setRepo(sampleData(), 'https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner')
    expect(set.settings.repo).toBe('dev.azure.com/contoso/Fabrikam Web/_git/planner')
  })
})
