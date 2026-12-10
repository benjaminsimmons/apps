import type { Task } from './types.ts'

export function stepsPrompt(task: Task): string {
  const lines = [
    'Break this task into 3 to 7 short, practical steps.',
    'Reply with one step per line and nothing else.',
    `Task: ${task.title}`
  ]
  
  if (task.notes) {
    lines.push(`Notes: ${task.notes}`)
  }
  
  return lines.join('\n')
}

export function parseSteps(answer: string): string[] {
  const steps: string[] = []
  const lines = answer.split('\n')
  
  for (const line of lines) {
    if (steps.length >= 10) break
    
    // Remove bullet or number prefix
    const step = line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, '').trim()
    
    // Skip empty steps
    if (step === '') continue
    
    // Truncate to 200 characters
    const truncatedStep = step.slice(0, 200)
    
    // Add to results
    steps.push(truncatedStep)
  }
  
  return steps
}
