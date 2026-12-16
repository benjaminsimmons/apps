import type { JSX } from 'react'
import { PanelResizer, clampTo, useStoredWidth, type WidthLimits } from './PanelResizer.tsx'

export const LIST_WIDTH_KEY = 'planner-list-width'
export const DEFAULT_LIST_WIDTH = 256
export const MIN_LIST_WIDTH = 160
export const MAX_LIST_WIDTH = 480

const LIMITS: WidthLimits = { min: MIN_LIST_WIDTH, max: MAX_LIST_WIDTH, dflt: DEFAULT_LIST_WIDTH }
export function clampWidth(width: number): number { return clampTo(width, LIMITS) }
export function useListWidth(): [number, (width: number) => void] { return useStoredWidth(LIST_WIDTH_KEY, LIMITS) }
export function ListResizer(props: ListResizerProps): JSX.Element {
  return <PanelResizer width={props.width} onChange={props.onChange} limits={LIMITS} className="list-resizer" label="Resize the list panel" edge="right" />
}

export interface ListResizerProps {
  width: number
  onChange: (width: number) => void
}
