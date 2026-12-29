import { fullAddress, MAX_LINK, webLink } from '../shared/webLink.ts'
import { ExerciseError } from './types.ts'
import type { Exercise, ExerciseLink } from './types.ts'

export const LINK_BAD = 'Write each link as a web address, such as https://example.com.'
export const LINK_NAME_LONG = 'Keep each link name under 100 characters.'
export const LINKS_MANY = 'An exercise can have at most 20 links.'
const MAX_LINKS = 20

/** The exercise's links that open a web page. One written with the older video address shows it as a link. */
export function linksOf(exercise: Exercise): ExerciseLink[] {
  const video = exercise.videoUrl?.trim() ?? ''
  const links = exercise.links ?? (video === '' ? [] : [{ name: 'Video', url: fullAddress(video) }])
  return links.filter((l) => webLink(l.url) !== null)
}

/** The words on a link's button: its name, or the website it opens. */
export function linkText(link: ExerciseLink): string {
  const name = link.name?.trim() ?? ''
  return name !== '' ? name : new URL(link.url).hostname.replace(/^www\./, '')
}

/** The typed links ready to save: blank rows left out, each address checked and written in full. */
export function checkLinks(typed: ExerciseLink[]): ExerciseLink[] {
  const rows = typed.map((l) => ({ name: l.name?.trim() ?? '', url: l.url.trim() })).filter((l) => l.name !== '' || l.url !== '')
  if (rows.length > MAX_LINKS) throw new ExerciseError(LINKS_MANY)
  return rows.map(({ name, url }) => {
    const full = fullAddress(url)
    if (url === '' || /\s/.test(full) || full.length > MAX_LINK || webLink(full) === null) throw new ExerciseError(LINK_BAD)
    if (name.length > 100) throw new ExerciseError(LINK_NAME_LONG)
    return name === '' ? { url: full } : { name, url: full }
  })
}

/** The exercise with these typed links in place of the ones it had, the older video address included. */
export function withLinks(exercise: Exercise, typed: ExerciseLink[] | undefined): Exercise {
  if (typed === undefined) return exercise
  const links = checkLinks(typed)
  const next = { ...exercise }
  delete next.links
  delete next.videoUrl
  return links.length === 0 ? next : { ...next, links }
}
