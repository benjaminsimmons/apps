/** Sharing parts of an app's data with other people: their changes come in or wait to be decided on, and each person's
 * file is kept up to date. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { keptApart, lastSent, readCopy, replyTerms, termsWith, type ReadCopy, type ShareApp } from './sharedCopy.ts'
import { putBack, takeIn, type Incoming } from './shareIncoming.ts'
import type { Choice, Records, ShareItem } from './shareParts.ts'
import { partText } from './sharePartFile.ts'
import { marksFrom, type Mark } from './shareMarks.ts'
import { answersTo, newKeys, sortIncoming, type Change } from './shareReview.ts'
import { withAnswers, withGot, withSeen, type Answer } from './shareTerms.ts'
import type { SharingApi, TextFor } from './sharing.ts'
import { samePerson, type Sharee, type Sharing } from './sharingList.ts'

/** How long after a change each person's file is saved, so typing does not save it over and over. */
export const PUBLISH_AFTER_MS = 1500

export const NOT_READ = 'Your own data has not been read from Google Drive yet, so nothing can be shared. Try again in a moment.'

/** The app's data as the page has it. `ready` is true once the person's own file has been read: before that, and when it
 * cannot be read, everything of theirs would look new and nothing would seem to be mine. */
export interface Held<D> { data: D; ready(): boolean; current(): D; take(next: D): void; save(): void; whenSaved(): Promise<void> }

/** One other person's file, and what they were last sent. */
interface Kept extends ReadCopy { last: Records | null }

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
  const { data, ready, current, take, save, whenSaved } = held
  const [list, setList] = useState<Sharing | null>(null)
  const [copies, setCopies] = useState<Kept[]>([])
  const clockRef = useRef(clock)
  useEffect(() => { clockRef.current = clock })
  /** As `copies`, for code that runs later than the page was drawn. */
  const newest = useRef<Kept[]>([])
  const keep = useCallback((next: Kept[]) => { newest.current = next; setCopies(next) }, [])
  /** Goes up when something was decided, so the files are saved. */
  const [decided, setDecided] = useState(0)
  /** One check or save of the files at a time. */
  const turn = useRef<Promise<unknown>>(Promise.resolve())
  const next = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const mine = turn.current.then(work, work)
    turn.current = mine.catch(() => undefined)
    return mine
  }, [])

  const fileFor = useCallback((email: string): TextFor => (terms, last) =>
    partText(app, current(), terms, lastSent({ app, saving }, last), newest.current.find((c) => samePerson({ ...c, file: '' }, email, ''))?.records ?? null), [app, saving, current])

  const publish = useCallback(async (people: Sharing) => {
    if (api === null) return
    for (const { email } of people.sharedWith.filter((s) => s.terms !== undefined)) {
      const last = lastSent({ app, saving }, await api.publish(email, fileFor(email)))
      keep(newest.current.map((c) => (samePerson({ ...c, file: '' }, email, '') ? { ...c, last } : c)))
    }
  }, [api, app, saving, fileFor, keep])

  const change = useCallback((parts: Incoming[]) => {
    if (parts.length === 0) return
    take(takeIn(app, current(), parts))
    save()
  }, [app, current, take, save])

  const check = useCallback(() => next(async () => {
    if (api === null) return
    if (!ready()) throw new Error(NOT_READ)
    const read = await api.check()
    let people = read.sharing
    const good = read.copies.flatMap(({ email, text, mine }): Kept[] => {
      const copy = readCopy({ app, saving }, email, text)
      return copy === null ? [] : [{ ...copy, last: lastSent({ app, saving }, mine) }]
    })
    for (const copy of good) {
      const terms = termsWith(app, shareeOf(people, copy.email), copy)
      const { take: parts } = sortIncoming(app, current(), copy.records, terms, copy.last)
      const keys = newKeys(app, terms, parts)
      // Noted first: without it, later changes to what came in would be left out.
      if (keys.length > 0 && shareeOf(people, copy.email)?.terms !== undefined) people = await api.edit(copy.email, (t) => withGot(t, keys))
      change(parts)
    }
    keep(good)
    setList(people)
    await publish(people)
  }), [api, app, saving, current, ready, change, publish, keep, next])

  const sharesParts = list?.sharedWith.some((s) => s.terms !== undefined) === true
  useEffect(() => {
    if (!sharesParts) return
    const timer = window.setTimeout(() => {
      // Their files are read first, so a change of theirs is seen before mine goes. A failed save is tried again at the next check.
      void whenSaved().then(check).catch(() => undefined)
    }, PUBLISH_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [sharesParts, data, decided, whenSaved, check])

  const state = useMemo<ShareState | null>(() => {
    if (api === null) return null
    const read = copies.filter((c) => list?.partners.some((p) => samePerson(p, c.email, p.file)) === true)
      .map((copy) => ({ copy, terms: termsWith(app, shareeOf(list, copy.email), copy) }))
    const then = (work: () => Promise<Sharing>) => next(async () => { setList(await work()) })
    const once = (work: () => Promise<Sharing>) => then(() => (ready() ? work() : Promise.reject(new Error(NOT_READ))))
    return {
      list, items: app.items(data), extras: app.extras,
      review: read.flatMap(({ copy, terms }) => sortIncoming(app, data, copy.records, terms, copy.last).review.map((c) => ({ email: copy.email, change: c }))),
      marks: read.flatMap(({ copy, terms }) => (copy.part === null ? [] : marksFrom(app, data, copy.part, terms, copy.last).map((m) => ({ ...m, email: copy.email })))),
      decidedBy: read.flatMap(({ copy }) => (copy.part?.decide === true ? [{ email: copy.email, keys: copy.part.keys }] : [])),
      apart: read.map(({ copy, terms }) => ({ email: copy.email, labels: keptApart(app, data, copy, terms) })).filter((a) => a.labels.length > 0),
      share: (email, choice, decide) => once(() => api.share(email, choice, decide, fileFor(email))),
      accept: (fileId, from) => once(() => api.accept(fileId, from, (text, before) => replyTerms({ app, saving }, current(), text, before), (terms, last) => partText(app, current(), terms, lastSent({ app, saving }, last)))),
      stop: (email) => then(() => api.stop(email)),
      dismiss: (email) => then(() => api.dismiss(email)),
      seen: (email, answers) => then(() => api.edit(email, (t) => withSeen(t, answers))),
      decide: (email, changes, ok) => once(async () => {
        const parts = changes.flatMap((c) => c.parts)
        const answers = changes.flatMap((c) => answersTo(c, ok))
        const people = await api.edit(email, (t) => withAnswers(ok ? withGot(t, newKeys(app, t, parts)) : t, answers))
        if (ok) change(parts)
        else if (parts.some((c) => c.mine !== null)) { take(putBack(app, current(), parts, clockRef.current())); save() }
        setDecided((n) => n + 1)
        return people
      }),
    }
  }, [api, app, saving, list, copies, data, current, ready, take, save, change, fileFor, next])

  return { state, check }
}
