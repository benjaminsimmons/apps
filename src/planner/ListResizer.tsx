import { useState, type JSX, type KeyboardEvent, type PointerEvent } from 'react'

export const LIST_WIDTH_KEY = 'planner-list-width'
export const DEFAULT_LIST_WIDTH = 256
export const MIN_LIST_WIDTH = 160
export const MAX_LIST_WIDTH = 480

export function clampWidth(width: number): number {
  if (!Number.isFinite(width)) {
    return DEFAULT_LIST_WIDTH
  }
  return Math.round(Math.min(Math.max(width, MIN_LIST_WIDTH), MAX_LIST_WIDTH))
}

export function useListWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState<number>(() => {
    const stored = localStorage.getItem(LIST_WIDTH_KEY)
    return stored ? clampWidth(Number(stored)) : DEFAULT_LIST_WIDTH
  })
  
  const setClampedWidth = (newWidth: number) => {
    const clamped = clampWidth(newWidth)
    setWidth(clamped)
    localStorage.setItem(LIST_WIDTH_KEY, String(clamped))
  }
  
  return [width, setClampedWidth]
}

export interface ListResizerProps {
  width: number
  onChange: (width: number) => void
}

export function ListResizer(props: ListResizerProps): JSX.Element {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        props.onChange(clampWidth(props.width + 16))
        break
      case 'ArrowLeft':
        event.preventDefault()
        props.onChange(clampWidth(props.width - 16))
        break
      case 'Home':
        event.preventDefault()
        props.onChange(DEFAULT_LIST_WIDTH)
        break
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const startX = event.clientX
    const startWidth = props.width
    
    const move = (e: globalThis.PointerEvent) => {
      props.onChange(clampWidth(startWidth + e.clientX - startX))
    }
    
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div
      className="list-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the list panel"
      aria-valuemin={MIN_LIST_WIDTH}
      aria-valuemax={MAX_LIST_WIDTH}
      aria-valuenow={props.width}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
    />
  )
}
