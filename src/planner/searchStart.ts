import type { Condition, PlannerData } from './types.ts'
import { liveLists } from './views.ts'

/** What an advanced search starts with. */
export interface SearchStart {
  /** The words typed, trimmed; '' for none. */
  words: string
  /** The lists searched, in the order given; empty for every list. */
  listIds: string[]
}

/** The start an address gives: its words trimmed, and the live lists it names, each once, in the order given. */
export function readStart(params: Record<string, string>, data: PlannerData): SearchStart {
  const known = new Set(liveLists(data).map((l) => l.id))
  const listIds: string[] = []
  for (const part of (params.lists ?? '').split(',')) {
    const id = part.trim()
    if (known.has(id) && !listIds.includes(id)) listIds.push(id)
  }
  return { words: (params.q ?? '').trim(), listIds }
}

/** The address parameters for a start: q for words, then lists for at least one list. */
export function startParams(start: SearchStart): Record<string, string> {
  const params: Record<string, string> = {}
  const words = start.words.trim()
  if (words !== '') params.q = words
  if (start.listIds.length > 0) params.lists = start.listIds.join(',')
  return params
}

/** The conditions a start gives: one group, the words first and then the lists; none when there is neither. */
export function startGroups(start: SearchStart, newId: () => string): Condition[][] {
  const words = start.words.trim()
  const group: Condition[] = []
  if (words !== '') group.push({ id: newId(), field: 'words', text: words })
  if (start.listIds.length > 0) group.push({ id: newId(), field: 'list', values: [...start.listIds] })
  return group.length === 0 ? [] : [group]
}

/** What a page keeps in its address when a task opens or closes on it. */
export function keptParams(view: string, params: Record<string, string>): Record<string, string> {
  const keys = view === 'search' ? ['q'] : view === 'advanced-search' ? ['q', 'lists'] : view === 'sprints' ? ['tab'] : []
  const kept: Record<string, string> = {}
  for (const key of keys) if (params[key] !== undefined) kept[key] = params[key]
  return kept
}
