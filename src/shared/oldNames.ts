import type { DeviceCopy, KeptCopy } from './deviceCopy.ts'

/** Files that have a new name, new to old. */
const OLD_NAMES: Record<string, string> = { 'retirement.json': 'budget.json' }

/** The name a file had before, or null when it has always had this one. */
export function oldName(file: string): string | null {
  return Object.hasOwn(OLD_NAMES, file) ? OLD_NAMES[file] : null
}

/** True for a name that is only read now, never written. */
export function isOldName(file: string): boolean {
  return Object.values(OLD_NAMES).includes(file)
}

/**
 * This device's copies, going on from the one kept under a file's old name until there is one under the new name, so
 * changes still waiting to be sent are not left behind. An account's own copy is named `<file> of <account>`.
 */
export function movedCopies(device: DeviceCopy): DeviceCopy {
  const before = async (name: string): Promise<KeptCopy | null> => {
    const [file, ...account] = name.split(' of ')
    const old = oldName(file)
    return old === null ? null : device.read([old, ...account].join(' of '))
  }
  return {
    read: async (name) => (await device.read(name)) ?? before(name),
    update: async (name, make) => {
      const old = await before(name)
      return (await device.update(name, (kept) => make(kept ?? old))) ?? old
    },
  }
}
