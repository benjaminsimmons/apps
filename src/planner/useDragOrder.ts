import { useState } from 'react'
import type { DragEvent } from 'react'
import { dropOn } from './order.ts'

/** Spread onto each row's element. */
export interface DragRowProps {
  draggable: true
  onDragStart: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onDragEnd: () => void
}

export interface DragOrder {
  /** The id being dragged, or null. */
  dragging: string | null
  /** The id of the row the dragged one is over, or null. */
  over: string | null
  rowProps(id: string): DragRowProps
}

/** `order` is the ids as shown; `onOrder` gets the new order after a drop that changes it. */
export function useDragOrder(order: string[], onOrder: (ids: string[]) => void, kind?: string): DragOrder {
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)

  const rowProps = (id: string): DragRowProps => ({
    draggable: true,
    onDragStart(e: DragEvent) {
      setDragging(id)
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', id)
        if (kind) {
          e.dataTransfer.setData(`application/x-planner-${kind}`, id)
        }
      }
    },
    onDragOver(e: DragEvent) {
      e.preventDefault()
      setOver(id)
    },
    onDrop(e: DragEvent) {
      e.preventDefault()
      if (dragging && dragging !== id) {
        const newOrder = dropOn(order, dragging, id)
        if (newOrder.join() !== order.join()) {
          onOrder(newOrder)
        }
      }
      setDragging(null)
      setOver(null)
    },
    onDragEnd() {
      setDragging(null)
      setOver(null)
    },
  })

  return { dragging, over, rowProps }
}
