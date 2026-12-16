import type { Size, Task } from './types.ts'
import { PlannerError } from './lists.ts'

/** Sizes, largest first, with what each means. */
export const SIZES: { size: Size; label: string }[] = [
  { size: 'H', label: 'H: more than four hours' },
  { size: 'M', label: 'M: one to four hours' },
  { size: 'L', label: 'L: under an hour' },
]

export function parseTokens(text: string): number | null {
  const trimmed = text.trim().replace(/,/g, '')
  if (trimmed === '') return null
  
  const regex = /^(\d+(?:\.\d+)?)\s*(?:([kKmM])?)$/
  const match = trimmed.match(regex)
  
  if (!match) {
    throw new PlannerError('Write tokens as a number, such as 200k or 1.5M.')
  }
  
  const num = parseFloat(match[1])
  const unit = match[2]?.toLowerCase()
  
  let result = num
  if (unit === 'k') {
    result *= 1000
  } else if (unit === 'm') {
    result *= 1000000
  }
  
  return Math.round(result)
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1000000) {
    const value = Number((tokens / 1000000).toFixed(1))
    return value % 1 === 0 ? `${value}M` : `${value}M`
  } else if (tokens >= 1000) {
    const value = Number((tokens / 1000).toFixed(1))
    return value % 1 === 0 ? `${value}k` : `${value}k`
  } else {
    return tokens.toString()
  }
}

export function taskTokens(task: Task): string {
  if (task.tokensActual !== undefined && task.tokenEstimate !== undefined) {
    return `${formatTokens(task.tokensActual)} of ${formatTokens(task.tokenEstimate)} tokens`
  } else if (task.tokenEstimate !== undefined) {
    return `${formatTokens(task.tokenEstimate)} tokens`
  } else if (task.tokensActual !== undefined) {
    return `${formatTokens(task.tokensActual)} tokens used`
  } else {
    return ''
  }
}

export function sizeTotal(tasks: Task[]): string {
  const counts: Record<Size, number> = { H: 0, M: 0, L: 0 }
  
  for (const task of tasks) {
    if (task.deleted || task.done || !task.estimate) continue
    counts[task.estimate]++
  }
  
  const parts: string[] = []
  for (const { size } of SIZES) {
    if (counts[size] > 0) {
      parts.push(`${counts[size]} ${size}`)
    }
  }
  
  return parts.join(' · ')
}

export function tokenTotal(tasks: Task[]): string {
  let estimateSum = 0
  let actualSum = 0
  let hasActual = false
  
  for (const task of tasks) {
    if (task.deleted) continue
    
    if (task.tokenEstimate !== undefined) {
      estimateSum += task.tokenEstimate
    }
    
    if (task.tokensActual !== undefined) {
      actualSum += task.tokensActual
      hasActual = true
    }
  }
  
  if (hasActual) {
    return `${formatTokens(actualSum)} of ${formatTokens(estimateSum)} tokens`
  } else if (estimateSum > 0) {
    return `${formatTokens(estimateSum)} tokens`
  } else {
    return ''
  }
}

export function workTotal(tasks: Task[]): string {
  const size = sizeTotal(tasks)
  const token = tokenTotal(tasks)
  
  if (size && token) {
    return `${size} · ${token}`
  } else if (size) {
    return size
  } else if (token) {
    return token
  } else {
    return ''
  }
}
