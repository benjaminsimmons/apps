import type { PlannerData } from './types.ts'
import type { BulkAction } from './bulkTypes.ts'
import { live } from '../shared/records.ts'

export function describeBulk(action: BulkAction, data: PlannerData): string {
  const lists = new Map(data.lists.map((l) => [l.id, l.name]))
  const tasks = new Map(data.tasks.map((t) => [t.id, t.title]))

  switch (action.kind) {
    case 'addTask': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      const parts = [`Add "${action.title}" to "${listName}"`]
      if (action.due) parts.push(`due ${action.due}`)
      return parts.join(', ')
    }

    case 'editTask': {
      const taskTitle = tasks.get(action.task)
      if (!taskTitle) return ''
      const parts: string[] = []

      if (action.title !== undefined) {
        parts.push(`rename it "${action.title}"`)
      }

      if (action.due === null) {
        parts.push('no due date')
      } else if (action.due !== undefined) {
        parts.push(`due ${action.due}`)
      }

      if (action.important !== undefined) {
        parts.push(action.important ? 'star it' : 'unstar it')
      }

      if (parts.length === 0) return ''

      return `Change "${taskTitle}": ${parts.join(', ')}`
    }

    case 'moveTask': {
      const taskTitle = tasks.get(action.task)
      const listName = lists.get(action.list)
      if (!taskTitle || !listName) return ''
      return `Move "${taskTitle}" to "${listName}"`
    }

    case 'deleteTask': {
      const taskTitle = tasks.get(action.task)
      if (!taskTitle) return ''
      return `Delete the task "${taskTitle}"`
    }

    case 'addList': {
      return `Add the list "${action.name}"`
    }

    case 'renameList': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      return `Rename the list "${listName}" to "${action.name}"`
    }

    case 'deleteList': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      const liveTasks = live(data.tasks).filter((t) => t.listId === action.list && !t.deleted)
      const count = liveTasks.length
      if (count === 0) {
        return `Delete the empty list "${listName}"`
      } else {
        const taskText = count === 1 ? '1 task' : `${count} tasks`
        return `Delete the list "${listName}" and its ${taskText}`
      }
    }

    case 'mergeLists': {
      const fromName = lists.get(action.from)
      const intoName = lists.get(action.into)
      if (!fromName || !intoName) return ''
      const liveTasks = live(data.tasks).filter((t) => t.listId === action.from && !t.deleted)
      const count = liveTasks.length
      if (count === 0) {
        return `Merge the empty list "${fromName}" into "${intoName}"`
      } else {
        const taskText = count === 1 ? '1 task' : `${count} tasks`
        return `Merge the list "${fromName}" into "${intoName}", moving its ${taskText}`
      }
    }

    case 'mergeTasks': {
      const intoTitle = tasks.get(action.into)
      if (!intoTitle) return ''
      const titles = action.tasks.map((id) => tasks.get(id)).filter(Boolean) as string[]
      if (titles.length === 0) return ''

      if (titles.length === 1) {
        return `Merge "${titles[0]}" into "${intoTitle}"`
      } else {
        const last = titles.pop()
        return `Merge "${titles.join('", "')}" and "${last}" into "${intoTitle}"`
      }
    }

    case 'orderLists': {
      const names = action.lists.map((id) => lists.get(id)).filter(Boolean) as string[]
      if (names.length === 0) return ''
      return `Put the lists in this order: "${names.join('", "')}"`
    }
  }
}

export function startsTicked(action: BulkAction): boolean {
  switch (action.kind) {
    case 'deleteTask':
    case 'deleteList':
      return false
    default:
      return true
  }
}
