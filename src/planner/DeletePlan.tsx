import { useState, type JSX } from 'react'

export interface DeletePlanProps {
  /** The plan's name, added to each button's accessible name. */
  name: string
  onDelete: () => void
}

/** The button that deletes a Focus plan, open or finished. It asks first. */
export function DeletePlan({ name, onDelete }: DeletePlanProps): JSX.Element {
  const [confirming, setConfirming] = useState(false)
  const button = (words: string, className: string, onClick: () => void) => (
    <button type="button" className={className} aria-label={`${words}: ${name}`} onClick={onClick}>{words}</button>
  )
  if (!confirming) return button('Delete plan', 'danger', () => { setConfirming(true) })
  return (
    <>
      <p>Delete this Focus plan? Its tasks stay in their lists. This cannot be undone.</p>
      {button('Yes, delete this plan', 'danger', onDelete)}
      {' '}
      {button('Keep it', 'secondary', () => { setConfirming(false) })}
    </>
  )
}
