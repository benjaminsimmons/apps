/** Sharing parts of an app's data with other people: their changes come in or wait to be decided on, and each person's
 * file is kept up to date. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { keptApart, readCopy, replyTerms, termsWith, type ReadCopy, type ShareApp } from './sharedCopy.ts'
import { putBack, takeIn, type Choice, type Incoming, type ShareItem } from './shareParts.ts'
import { partText } from './sharePartFile.ts'
import { answersTo, marksFrom, newKeys, sortIncoming, type Change, type Mark } from './shareReview.ts'
import { withAnswers, withGot, withSeen, type Answer } from './shareTerms.ts'
import type { SharingApi } from './sharing.ts'
import { samePerson, type Sharee, type Sharing } from './sharingList.ts'

/** How long after a change each person's file is saved, so typing does not save it over and over. */
export const PUBLISH_AFTER_MS = 1500

/** The app's data as the page has it. */
export interface Held<D> { data: D; loaded: boolean; current(): D; take(next: D): void; save(): void; whenSaved(): Promise<void> }

export interface ShareState {
  /** Null until it has first been read. */
  list: Sharing | null
  /** What can be ticked, and what starts unticked under "Everything" too. */
  items: ShareItem[]
  extras: ShareItem[]
  /** Other people's changes this person has yet to decide on. */
  review: { email: string; change: Change }[]
  /** Where this person's own changes stand with whoever decides on them. */
  marks: (Mark & { email: string })[]
  /** Who decides on this person's changes, and the keys of what they decide on. */
  decidedBy: { email: string; keys: string[] }[]
  /** What someone shares that this person has their own of and has not ticked. */
  apart: { email: string; labels: string[] }[]
  share(email: string, choice: Choice, decide: boolean): Promise<void>
  accept(fileId: string, from: string): Promise<void>
  stop(email: string): Promise<void>
  dismiss(email: string): Promise<void>
  /** Accepts or refuses changes from one person. */
  decide(email: string, changes: Change[], ok: boolean): Promise<void>
  /** Puts away answers this person has read. */
  seen(email: string, answers: Answer[]): Promise<void>
}

const shareeOf = (list: Sharing | null, email: string): Sharee | null => list?.sharedWith.find((s) => samePerson(s, email, s.file)) ?? null

/** Null without `api`, when nothing can be shared. `check` reads everyone's files now. */
export function useSharing<D>(api: SharingApi | null, shared: ShareApp<D>, held: Held<D>, clock: () => Date): { state: ShareState | null; check(): Promise<void> } {
  const { app, saving } = shared
  const { data, loaded, current, take, save, whenSaved } = held
  const [list, setList] = useState<Sharing | null>(null)
  const [copies, setCopies] = useState<ReadCopy[]>([])
  const clockRef = useRef(clock)
  useEffect(() => { clockRef.current = clock })
  /** The text last saved for each person. */
  const sent = useRef(new Map<string, string>())
  /** One check or save of the files at a time. */
  const turn = useRef<Promise<unknown>>(Promise.resolve())
  const next = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const mine = turn.current.then(work, work)
    turn.current = mine.catch(() => undefined)
    return mine
  }, [])

  const publish = useCallback(async (people: Sharing) => {
    if (api === null) return
    for (const { email, terms } of people.sharedWith) {
      if (terms === undefined) continue
      const text = partText(app, current(), terms)
      if (sent.current.get(email) === text) continue
      await api.publish(email, text)
      sent.current.set(email, text)
    }
  }, [api, app, current])

  const change = useCallback((parts: Incoming[]) => {
    if (parts.length === 0) return
    take(takeIn(app, current(), parts))
    save()
  }, [app, current, take, save])

  const check = useCallback(() => next(async () => {
    if (api === null) return
    const read = await api.check()
    let people = read.sharing
    const good = read.copies.flatMap(({ email, text }) => readCopy({ app, saving }, email, text) ?? [])
    for (const copy of good) {
      const terms = termsWith(app, shareeOf(people, copy.email), copy)
      const { take: parts } = sortIncoming(app, current(), copy.records, terms)
      const keys = newKeys(app, terms, parts)
      // Noted first: without it, later changes to what came in would be left out.
      if (keys.length > 0 && shareeOf(people, copy.email)?.terms !== undefined) people = await api.edit(copy.email, (t) => withGot(t, keys))
      change(parts)
    }
    setCopies(good)
    setList(people)
    await publish(people)
  }), [api, app, saving, current, change, publish, next])

  const sharesParts = api !== null && loaded && list !== null && list.sharedWith.some((s) => s.terms !== undefined)
  useEffect(() => {
    if (!sharesParts || list === null) return
    const timer = window.setTimeout(() => {
      // A failed save is tried again at the next check.
      void whenSaved().then(() => next(() => publish(list))).catch(() => undefined)
    }, PUBLISH_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [sharesParts, list, data, whenSaved, next, publish])

  const state = useMemo<ShareState | null>(() => {
    if (api === null) return null
    const read = copies.filter((c) => list?.partners.some((p) => samePerson(p, c.email, p.file)) === true)
      .map((copy) => ({ copy, terms: termsWith(app, shareeOf(list, copy.email), copy) }))
    const then = (work: () => Promise<Sharing>) => next(async () => { setList(await work()) })
    return {
      list, items: app.items(data), extras: app.extras,
      review: read.flatMap(({ copy, terms }) => sortIncoming(app, data, copy.records, terms).review.map((c) => ({ email: copy.email, change: c }))),
      marks: read.flatMap(({ copy, terms }) => (copy.part === null ? [] : marksFrom(app, data, copy.part, terms).map((m) => ({ ...m, email: copy.email })))),
      decidedBy: read.flatMap(({ copy }) => (copy.part?.decide === true ? [{ email: copy.email, keys: copy.part.keys }] : [])),
      apart: read.map(({ copy, terms }) => ({ email: copy.email, labels: keptApart(app, data, copy, terms) })).filter((a) => a.labels.length > 0),
      share: (email, choice, decide) => then(() => api.share(email, choice, decide, (terms) => partText(app, current(), terms))),
      accept: (fileId, from) => then(() => api.accept(fileId, from, (text, before) => replyTerms({ app, saving }, current(), text, before), (terms) => partText(app, current(), terms))),
      stop: (email) => then(() => { sent.current.delete(email); return api.stop(email) }),
      dismiss: (email) => then(() => api.dismiss(email)),
      seen: (email, answers) => then(() => api.edit(email, (t) => withSeen(t, answers))),
      decide: (email, changes, ok) => then(async () => {
        const parts = changes.flatMap((c) => c.parts)
        const answers = changes.flatMap((c) => answersTo(c, ok))
        const people = await api.edit(email, (t) => withAnswers(ok ? withGot(t, newKeys(app, t, parts)) : t, answers))
        if (ok) change(parts)
        else if (parts.some((c) => c.mine !== null)) { take(putBack(app, current(), parts, clockRef.current())); save() }
        return people
      }),
    }
  }, [api, app, saving, list, copies, data, current, take, save, change, next])

  return { state, check }
}
