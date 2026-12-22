import type { LayoutField } from './types.ts'

/** Every built-in field a layout can show or hide, in the order Task details shows them. `extras` fields show only with the planning extras on. */
export const LAYOUT_FIELDS: { field: LayoutField; label: string; extras: boolean }[] = [
  { field: 'list', label: 'List', extras: false },
  { field: 'due', label: 'Due date', extras: false },
  { field: 'remind', label: 'Reminder', extras: false },
  { field: 'repeat', label: 'Repeat', extras: false },
  { field: 'notes', label: 'Notes', extras: false },
  { field: 'doneWhen', label: 'Done when', extras: false },
  { field: 'waiting', label: 'Waiting for Ben', extras: false },
  { field: 'priority', label: 'Priority', extras: true },
  { field: 'focus', label: 'Focus plan', extras: true },
  { field: 'size', label: 'Size', extras: true },
  { field: 'tokens', label: 'Tokens', extras: true },
  { field: 'code', label: 'Spec cards and branch', extras: true },
  { field: 'steps', label: 'Steps', extras: false },
]

/** Every built-in field, in that order. */
export const ALL_FIELDS: LayoutField[] = LAYOUT_FIELDS.map((f) => f.field)
