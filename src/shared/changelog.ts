import changelog from '../../changelog.json'

export type ChangeApp = 'all' | 'planner' | 'trip' | 'menu' | 'exercise'

export const CHANGE_APPS: ChangeApp[] = ['all', 'planner', 'trip', 'menu', 'exercise']

export const CHANGE_APP_LABELS: Record<ChangeApp, string> = {
  all: 'All apps', planner: 'Planner', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner',
}

export interface Change { app: ChangeApp; text: string }
export interface Release { edition: 'test' | 'main'; version: number; date: string; changes: Change[] }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isApp(value: unknown): value is ChangeApp {
  return typeof value === 'string' && (CHANGE_APPS as string[]).includes(value)
}

/** Throws an `Error` naming the first thing wrong. */
export function parseChangelog(value: unknown): Release[] {
  if (!isObject(value) || !Array.isArray(value.releases)) throw new Error('Change log: releases is missing')
  return (value.releases as unknown[]).map((entry, i) => {
    const wrong = (what: string) => new Error('Change log release ' + (i + 1) + ': ' + what + ' is wrong')
    if (!isObject(entry)) throw wrong('the release')
    if (entry.edition !== 'test' && entry.edition !== 'main') throw wrong('edition')
    if (typeof entry.version !== 'number' || !Number.isInteger(entry.version) || entry.version < 1) throw wrong('version')
    if (typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) throw wrong('date')
    if (!Array.isArray(entry.changes) || entry.changes.length === 0) throw wrong('changes')
    const changes = (entry.changes as unknown[]).map((change) => {
      if (!isObject(change) || !isApp(change.app)) throw wrong('app')
      if (typeof change.text !== 'string' || change.text.trim() === '') throw wrong('text')
      return { app: change.app, text: change.text.trim() }
    })
    return { edition: entry.edition, version: entry.version, date: entry.date, changes }
  })
}

export function releasesFor(releases: Release[], test: boolean, app: ChangeApp): Release[] {
  return releases
    .filter((r) => r.edition === 'main' || test)
    .map((r) => ({ ...r, changes: app === 'all' ? r.changes : r.changes.filter((c) => c.app === app || c.app === 'all') }))
    .filter((r) => r.changes.length > 0)
    .sort((a, b) => (a.date === b.date ? b.version - a.version : a.date < b.date ? 1 : -1))
}

/** `2026-12-13` → `Sun 13 Dec 2026`. */
export function releaseDay(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const when = new Date(year, month - 1, day)
  return DAYS[when.getDay()] + ' ' + when.getDate() + ' ' + MONTHS[when.getMonth()] + ' ' + when.getFullYear()
}

export const RELEASES: Release[] = parseChangelog(changelog)
