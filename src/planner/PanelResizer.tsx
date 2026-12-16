import { useState, type JSX, type KeyboardEvent, type PointerEvent } from 'react'

export interface WidthLimits { min: number; max: number; dflt: number }

/** Rounds `width` and keeps it within the limits; a value that is not a finite number gives `dflt`. */
export function clampTo(width: number, limits: WidthLimits): number {
  if (!Number.isFinite(width)) return limits.dflt
  return Math.min(Math.max(Math.round(width), limits.min), limits.max)
}

/** A width kept in localStorage under `key`. */
export function useStoredWidth(key: string, limits: WidthLimits): [number, (width: number) => void] {
  const [storedWidth, setStoredWidth] = useState<number>(() => {
    const saved = localStorage.getItem(key)
    return saved ? clampTo(Number(saved), limits) : limits.dflt
  })

  const setter = (width: number) => {
    const clamped = clampTo(width, limits)
    setStoredWidth(clamped)
    localStorage.setItem(key, String(clamped))
  }

  return [storedWidth, setter]
}

export interface PanelResizerProps {
  width: number
  onChange: (width: number) => void
  limits: WidthLimits
  className: string
  label: string
  /** Which edge of its panel the handle is on: 'right' widens to the right, 'left' widens to the left. */
  edge: 'right' | 'left'
}

export function PanelResizer(props: PanelResizerProps): JSX.Element {
  const sign = props.edge === 'left' ? -1 : 1
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null
    if (event.key === 'ArrowRight') next = clampTo(props.width + 16 * sign, props.limits)
    if (event.key === 'ArrowLeft') next = clampTo(props.width - 16 * sign, props.limits)
    if (event.key === 'Home') next = props.limits.dflt
    if (next === null) return
    event.preventDefault()
    props.onChange(next)
  }
  const down = (event: PointerEvent<HTMLDivElement>) => {
    const startX = event.clientX
    const startWidth = props.width
    const move = (e: globalThis.PointerEvent) => props.onChange(clampTo(startWidth + sign * (e.clientX - startX), props.limits))
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div
      className={props.className}
      role="separator"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuemin={props.limits.min}
      aria-valuemax={props.limits.max}
      aria-valuenow={props.width}
      tabIndex={0}
      onKeyDown={key}
      onPointerDown={down}
    />
  )
}
