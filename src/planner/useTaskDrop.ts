import { useState, type DragEvent } from 'react'

export const TASK_TYPE = 'application/x-planner-task'

export interface TaskDrop {
  /** True while a dragged task is over the box. */
  over: boolean
  /** Spread onto the box's element. */
  props: {
    onDragOver: (e: DragEvent) => void
    onDragLeave: () => void
    onDrop: (e: DragEvent) => void
  }
}

export function useTaskDrop(onTask?: (taskId: string) => void): TaskDrop {
  const [over, setOver] = useState(false)

  const hasTask = (e: DragEvent) => Array.from(e.dataTransfer.types).includes(TASK_TYPE)

  const onDragOver = (e: DragEvent) => {
    if (!onTask || !hasTask(e)) {
      return
    }
    e.preventDefault()
    setOver(true)
  }

  const onDragLeave = () => {
    setOver(false)
  }

  const onDrop = (e: DragEvent) => {
    setOver(false)
    if (!onTask || !hasTask(e)) {
      return
    }
    e.preventDefault()
    const taskId = e.dataTransfer.getData(TASK_TYPE)
    if (taskId !== '') {
      onTask(taskId)
    }
  }

  return {
    over,
    props: {
      onDragOver,
      onDragLeave,
      onDrop,
    },
  }
}
