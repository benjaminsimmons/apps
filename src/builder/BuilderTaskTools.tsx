/** What App Builder adds to a task's details: the readiness check, Start work, the branch review and the GitHub issue. */
import { useContext, type JSX } from 'react'
import { AttachmentStoreContext } from '../shared/attachContext.ts'
import { askGemini } from '../shared/gemini.ts'
import type { PartsTaskProps } from '../planner/appParts.ts'
import { checkReadiness } from '../planner/checkReadiness.ts'
import { codingOn, isDevTask } from '../planner/codingSetting.ts'
import { questionsNotes, READINESS_MODEL } from '../planner/readiness.ts'
import { BranchReview } from './BranchReview.tsx'
import { ReadinessCheck } from './ReadinessCheck.tsx'
import { StartWorkButton } from './StartWorkButtons.tsx'
import { WorkIssueBox } from './WorkIssueBox.tsx'

/** Nothing with Coding with AI off. */
export function BuilderTaskTools({ task, data, actions, geminiKey, fetchFn, addNotes }: PartsTaskProps): JSX.Element | null {
  const attachments = useContext(AttachmentStoreContext)
  if (!codingOn(data)) return null
  const checkReady = () => checkReadiness(task, data, attachments, { id: task.id, title: task.title },
    (prompt, files) => askGemini(fetchFn, geminiKey, prompt, READINESS_MODEL, files))
  return (
    <>
      {geminiKey !== '' && isDevTask(data, task) && <ReadinessCheck onCheck={checkReady} onAddQuestions={(questions) => addNotes(questionsNotes(questions))} />}
      <StartWorkButton task={task} data={data} onStart={actions.startWork} />
      <BranchReview task={task} repo={data.settings.repo} fetchFn={fetchFn} geminiKey={geminiKey} onFindings={(branch, findings) => actions.geminiReview(task.id, branch, findings)} />
      <WorkIssueBox task={task} repo={data.settings.repo} fetchFn={fetchFn} />
    </>
  )
}
