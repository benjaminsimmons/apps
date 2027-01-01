const savers = new Set<() => void>()

/** Calls `save` just before the page goes, for something typed that is otherwise saved only as its panel closes. Gives what stops it. */
export function beforeLeaving(save: () => void): () => void {
  savers.add(save)
  return () => { savers.delete(save) }
}

/** Saves what is still only typed. Call before going to another address: a page that goes does not close its panels first. */
export function saveTyped(): void {
  for (const save of [...savers]) save()
}
