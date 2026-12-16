import type { PlannerData, Task } from './types.ts'
import { listTasks } from './views.ts'

export function stepsPrompt(task: Task, data: PlannerData, wholeList: boolean): string {
  const lines: string[] = []
  
  if (task.steps.length === 0) {
    lines.push('Break this task into 3 to 7 short, practical steps.')
  } else {
    lines.push('Suggest up to 5 more short, practical steps for this task. Do not repeat the steps it already has.')
  }
  
  lines.push('Reply with one step per line and nothing else.')
  lines.push(`Task: ${task.title}`)
  
  const list = data.lists.find(l => l.id === task.listId)
  if (list) {
    lines.push(`List: ${list.name}`)
  }
  
  if (task.notes) {
    lines.push(`Notes: ${task.notes}`)
  }
  
  if (task.doneWhen) {
    lines.push(`Done when: ${task.doneWhen}`)
  }
  
  if (task.due) {
    lines.push(`Due: ${task.due}`)
  }
  
  if (task.priority !== '') {
    lines.push(`Priority: ${task.priority}`)
  }
  
  if (task.focusId) {
    const plan = data.plans.find(p => p.id === task.focusId)
    if (plan) {
      if (plan.goal) {
        lines.push(`Focus plan: ${plan.name} (goal: ${plan.goal})`)
      } else {
        lines.push(`Focus plan: ${plan.name}`)
      }
    }
  }
  
  if (task.estimate) {
    lines.push(`Size: ${task.estimate}`)
  }
  
  if (task.steps.length > 0) {
    lines.push('Steps it already has:')
    for (const step of task.steps) {
      if (step.done) {
        lines.push(`- ${step.title} (done)`)
      } else {
        lines.push(`- ${step.title}`)
      }
    }
  }
  
  if (wholeList && list) {
    const otherTasks = listTasks(data, task.listId)
      .filter(t => !t.done && t.id !== task.id)
    
    if (otherTasks.length > 0) {
      lines.push('Other tasks in this list:')
      for (const otherTask of otherTasks) {
        lines.push(`- ${otherTask.title}`)
        for (const step of otherTask.steps) {
          lines.push(`  - ${step.title}`)
        }
      }
    }
  }
  
  return lines.join('\n')
}

export function parseSteps(answer: string): string[] {
  const steps: string[] = []
  const lines = answer.split('\n')
  
  for (const line of lines) {
    if (steps.length >= 10) break
    
    const step = line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, '').trim()
    
    if (step !== '') {
      steps.push(step.slice(0, 200))
    }
  }
  
  return steps
}
