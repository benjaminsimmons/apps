import type { Rec } from './records.ts'
import { NOT_A_PAGE, PAGE_MAX } from './aiAnswer.ts'
import { todayString } from './dates.ts'

export interface SavedPage extends Rec {
  name: string
  /** The whole web page, as Gemini wrote it. */
  html: string
  /** The day it was saved, YYYY-MM-DD. */
  savedOn: string
}

export const PAGE_NAME_MAX = 80
export const NAME_NEEDED = 'Give the page a name.'
export const PAGE_NOT_FOUND = 'That page no longer exists.'

const cut = (name: string) => name.trim().slice(0, PAGE_NAME_MAX).trim()

/** A name for a new page from what was asked: its first line, trimmed, cut to `PAGE_NAME_MAX` characters; `Gemini's page` when that is empty. */
export function pageName(request: string): string {
  const name = cut(request.trim().split('\n')[0])
  return name === '' ? "Gemini's page" : name
}

/** The live pages, in the order saved. */
export function livePages(pages: SavedPage[] | undefined): SavedPage[] {
  return (pages ?? []).filter((p) => p.deleted !== true)
}

function named(name: string): string {
  const n = cut(name)
  if (n === '') throw new Error(NAME_NEEDED)
  return n
}

function find(pages: SavedPage[] | undefined, id: string): SavedPage[] {
  const list = pages ?? []
  if (!list.some((p) => p.id === id && p.deleted !== true)) throw new Error(PAGE_NOT_FOUND)
  return list
}

export function addPage(pages: SavedPage[] | undefined, name: string, html: string, now: Date, id: string): SavedPage[] {
  const n = named(name)
  if (html.length > PAGE_MAX) throw new Error(NOT_A_PAGE)
  return [...(pages ?? []), { id, updatedAt: now.toISOString(), name: n, html, savedOn: todayString(now) }]
}

export function renamePage(pages: SavedPage[] | undefined, id: string, name: string, now: Date): SavedPage[] {
  const n = named(name)
  return find(pages, id).map((p) => (p.id === id ? { ...p, name: n, updatedAt: now.toISOString() } : p))
}

export function deletePage(pages: SavedPage[] | undefined, id: string, now: Date): SavedPage[] {
  return find(pages, id).map((p) => (p.id === id ? { ...p, deleted: true, updatedAt: now.toISOString() } : p))
}

/** True when `value` is a saved page as written in a data file. */
export function isSavedPage(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.updatedAt === 'string' && typeof v.name === 'string' && typeof v.html === 'string'
    && typeof v.savedOn === 'string' && (v.deleted === undefined || typeof v.deleted === 'boolean')
}
