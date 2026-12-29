/** Who shares which app with whom, as kept in `sharing.json` in the person's own Drive. */
import { isObject, listOf } from './jsonParts.ts'
import { parseTerms, type Terms } from './shareTerms.ts'

/** Someone whose copy of an app's file this person picked, so their changes merge in. */
export interface Partner { email: string; file: string; fileId: string }
/** Someone this person shares an app with. Without `terms` it is a share made before parts could be chosen: the app's whole file. */
export interface Sharee { email: string; file: string; terms?: Terms }
/** `ended`: who stopped sharing which app's file with this person, so the app ended sharing with them too; left out when there are none. */
export interface Sharing { partners: Partner[]; sharedWith: Sharee[]; ended?: Sharee[] }

export function emptySharing(): Sharing {
  return { partners: [], sharedWith: [] }
}

export function parseSharing(text: string | null): Sharing {
  if (text === null) return emptySharing()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return emptySharing()
  }
  if (!isObject(value)) return emptySharing()
  const partners: Partner[] = []
  for (const p of listOf(value.partners)) {
    if (typeof p.email === 'string' && typeof p.file === 'string' && typeof p.fileId === 'string') {
      partners.push({ email: p.email, file: p.file, fileId: p.fileId })
    }
  }
  const sharees = (list: unknown): Sharee[] => listOf(list).flatMap((s) => {
    if (typeof s.email !== 'string' || typeof s.file !== 'string') return []
    const terms = parseTerms(s.terms)
    return [{ email: s.email, file: s.file, ...(terms === null ? {} : { terms }) }]
  })
  const sharedWith = sharees(value.sharedWith)
  // Menu planner was the first app shared, and noted only the address.
  const early = Array.isArray(value.ended) ? value.ended.filter((e): e is string => typeof e === 'string') : []
  const ended = [...early.map((email) => ({ email, file: 'menu.json' })), ...sharees(value.ended)]
  return ended.length > 0 ? { partners, sharedWith, ended } : { partners, sharedWith }
}

export function samePerson(a: { email: string; file: string }, email: string, file: string): boolean {
  return a.email.toLowerCase() === email.toLowerCase() && a.file === file
}

export function addPartner(sharing: Sharing, partner: Partner): Sharing {
  const partners = sharing.partners.filter((p) => !samePerson(p, partner.email, partner.file))
  return { partners: [...partners, partner], sharedWith: sharing.sharedWith, ...endedWithout(sharing, partner.email, partner.file) }
}

export function addSharee(sharing: Sharing, sharee: Sharee): Sharing {
  const sharedWith = sharing.sharedWith.filter((s) => !samePerson(s, sharee.email, sharee.file))
  return { partners: sharing.partners, sharedWith: [...sharedWith, sharee], ...endedWithout(sharing, sharee.email, sharee.file) }
}

/** `ended` without this person for this file, as a spread: empty means no `ended` at all. */
function endedWithout(sharing: Sharing, email: string, file: string): Pick<Sharing, 'ended'> {
  const ended = (sharing.ended ?? []).filter((e) => !samePerson(e, email, file))
  return ended.length > 0 ? { ended } : {}
}

export function removePerson(sharing: Sharing, email: string, file: string): Sharing {
  return {
    partners: sharing.partners.filter((p) => !samePerson(p, email, file)),
    sharedWith: sharing.sharedWith.filter((s) => !samePerson(s, email, file)),
    ...(sharing.ended === undefined ? {} : { ended: sharing.ended }),
  }
}

export function endPerson(sharing: Sharing, email: string, file: string): Sharing {
  const removed = removePerson(sharing, email, file)
  const ended = sharing.ended ?? []
  const known = ended.some((e) => samePerson(e, email, file))
  return { partners: removed.partners, sharedWith: removed.sharedWith, ended: known ? ended : [...ended, { email, file }] }
}

export function dismissEnded(sharing: Sharing, email: string, file: string): Sharing {
  return { partners: sharing.partners, sharedWith: sharing.sharedWith, ...endedWithout(sharing, email, file) }
}

/** Only what is about one app's file, for that app's own page: sharing.json lists every app's. */
export function sharingOf(sharing: Sharing, file: string): Sharing {
  const mine = (s: { file: string }) => s.file === file
  const ended = (sharing.ended ?? []).filter(mine)
  return { partners: sharing.partners.filter(mine), sharedWith: sharing.sharedWith.filter(mine), ...(ended.length > 0 ? { ended } : {}) }
}


/** The terms agreed with one person changed by `edit`; unchanged when there are none. */
export function editTerms(sharing: Sharing, email: string, file: string, edit: (terms: Terms) => Terms): Sharing {
  return { ...sharing, sharedWith: sharing.sharedWith.map((s) => (samePerson(s, email, file) && s.terms !== undefined ? { ...s, terms: edit(s.terms) } : s)) }
}
