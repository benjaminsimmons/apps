import changelog from '../../changelog.json'

/** A version line: one per app, and `platform` for the shared code every app uses. */
export type Line = 'planner' | 'builder' | 'trip' | 'menu' | 'exercise' | 'retirement' | 'platform'

export const LINES: Line[] = ['planner', 'builder', 'trip', 'menu', 'exercise', 'retirement', 'platform']

export const LINE_NAMES: Record<Line, string> = {
  planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner', platform: 'Platform',
}

/** What the What changed page can show: everything, or one line. */
export type ChangeFilter = 'all' | Line

export const CHANGE_FILTERS: ChangeFilter[] = ['all', ...LINES]

export const CHANGE_FILTER_LABELS: Record<ChangeFilter, string> = {
  all: 'All apps', planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner', platform: 'Platform (all apps)',
}

/** `task` is the exact title of the Planner task the change finished. */
export interface Change { app: Line; text: string; task?: string }
export interface Release {
  edition: 'test' | 'main'
  build: number
  /** When it was merged, an ISO time with its offset, for example `2026-12-13T09:00:01+10:00`. */
  time: string
  /** The new version of each line it changes, written major.minor.patch. */
  versions: Partial<Record<Line, string>>
  changes: Change[]
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isLine(value: unknown): value is Line {
  return typeof value === 'string' && (LINES as string[]).includes(value)
}

function timeOf(release: Release): number {
  return new Date(release.time).getTime()
}

/** The versions one step on from `version`: the next patch, minor and major. */
export function nextVersions(version: string): string[] {
  const [major, minor, patch] = version.split('.').map(Number)
  return [major + '.' + minor + '.' + (patch + 1), major + '.' + (minor + 1) + '.0', major + 1 + '.0.0']
}

function checkOrder(releases: Release[]): void {
  const latest: Partial<Record<Line, string>> = {}
  const given: Record<string, boolean> = {}
  const oldestFirst = releases.map((r, i) => ({ r, i })).sort((a, b) => timeOf(a.r) - timeOf(b.r))
  for (const { r, i } of oldestFirst) {
    for (const line of LINES) {
      const version = r.versions[line]
      if (version === undefined) continue
      const before = latest[line]
      const ok = before === undefined
        ? version === '1.0.0'
        : r.edition === 'test' ? nextVersions(before).includes(version) : given[line + ' ' + version] === true
      if (!ok) throw new Error('Change log release ' + (i + 1) + ': ' + line + ' ' + version + ' is not the next version')
      if (r.edition === 'test') given[line + ' ' + version] = true
      latest[line] = version
    }
  }
}

/** Throws an `Error` naming the first thing wrong. */
export function parseChangelog(value: unknown): Release[] {
  if (!isObject(value) || !Array.isArray(value.releases)) throw new Error('Change log: releases is missing')
  const releases = (value.releases as unknown[]).map((entry, i): Release => {
    const wrong = (what: string) => new Error('Change log release ' + (i + 1) + ': ' + what + ' is wrong')
    if (!isObject(entry)) throw wrong('the release')
    if (entry.edition !== 'test' && entry.edition !== 'main') throw wrong('edition')
    if (typeof entry.build !== 'number' || !Number.isInteger(entry.build) || entry.build < 1) throw wrong('build')
    if (typeof entry.time !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(entry.time) || Number.isNaN(new Date(entry.time).getTime())) throw wrong('time')
    if (!isObject(entry.versions) || Object.keys(entry.versions).length === 0) throw wrong('versions')
    const versions: Partial<Record<Line, string>> = {}
    for (const [line, version] of Object.entries(entry.versions)) {
      if (!isLine(line) || typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw wrong('versions')
      versions[line] = version
    }
    if (!Array.isArray(entry.changes) || entry.changes.length === 0) throw wrong('changes')
    const changes = (entry.changes as unknown[]).map((change): Change => {
      if (!isObject(change) || !isLine(change.app)) throw wrong('app')
      if (typeof change.text !== 'string' || change.text.trim() === '') throw wrong('text')
      if (change.task !== undefined && (typeof change.task !== 'string' || change.task.trim() === '')) throw wrong('task')
      return { app: change.app, text: change.text.trim(), ...(typeof change.task === 'string' && { task: change.task }) }
    })
    // A version may go up with no line of its own: a change shows once, under the app it is for, though it touched shared code too
    if (changes.some((c) => versions[c.app] === undefined)) throw wrong('versions')
    return { edition: entry.edition, build: entry.build, time: entry.time, versions, changes }
  })
  checkOrder(releases)
  return releases
}

export function releasesFor(releases: Release[], test: boolean, filter: ChangeFilter): Release[] {
  return releases
    .filter((r) => r.edition === 'main' || test)
    .map((r) => ({ ...r, changes: filter === 'all' ? r.changes : r.changes.filter((c) => c.app === filter || c.app === 'platform') }))
    .filter((r) => r.changes.length > 0)
    .sort((a, b) => timeOf(b) - timeOf(a))
}

/** The newest version of each line among the releases this site shows. */
export function currentVersions(releases: Release[], test: boolean): Partial<Record<Line, string>> {
  const current: Partial<Record<Line, string>> = {}
  for (const r of releasesFor(releases, test, 'all')) {
    for (const line of LINES) {
      const version = r.versions[line]
      if (current[line] === undefined && version !== undefined) current[line] = version
    }
  }
  return current
}

/** What the foot of a page names, for example `['Menu planner 1.1.0', 'Platform 1.5.0']`. */
export function versionParts(versions: Partial<Record<Line, string>>, app: string): string[] {
  const parts: string[] = []
  const line = LINES.find((l) => l === app && l !== 'platform')
  if (line !== undefined && versions[line] !== undefined) parts.push(LINE_NAMES[line] + ' ' + versions[line])
  if (versions.platform !== undefined) parts.push('Platform ' + versions.platform)
  return parts
}

export const RELEASES: Release[] = parseChangelog(changelog)
