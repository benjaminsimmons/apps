import type { DateString, PlannerData, ProposalChange } from './types.ts'
import type { BulkTaskFields } from './bulkTaskFields.ts'

export type BulkAction =
  | { kind: 'addTask'; list: string; title: string; due?: DateString }
  | ({ kind: 'editTask'; task: string } & BulkTaskFields)
  | { kind: 'moveTask'; task: string; list: string }
  | { kind: 'deleteTask'; task: string }
  | { kind: 'addList'; name: string }
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'setListArea'; list: string; area: string | null }
  | { kind: 'deleteList'; list: string }
  | { kind: 'mergeLists'; from: string; into: string }
  | { kind: 'mergeTasks'; tasks: string[]; into: string }
  | { kind: 'orderLists'; lists: string[] }
  /** A change to a setting, a task layout or a saved search, which only becomes a proposal ("Allow Gemini to alter settings"). */
  | { kind: 'propose'; change: ProposalChange; why: string }

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface BulkUndo { before: PlannerData; after: PlannerData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."
