/**
 * Which adventures are open (Anton, 23.12.2026): at the start the first one of the Old and the first one of the New Testament. Every adventure
 * the child finishes (all its stages; the big quiz is not needed) opens three more: two of the same testament and one of the other, each in the
 * order of the time line of the Bible. So there is always more to choose from, and no child has to finish all of the open ones. When one
 * testament has no more to give, its share goes to the other. An adventure the child has already begun stays open. Adventures that are not in
 * this build do not count. The family games use all adventures.
 */
import { TIMELINE } from '@/data/adventures/timeline'
import { inBibleOrder } from '@/utils/continueJourney'
import { nextStageIndex } from '@/utils/adventureScore'
import type { Journey, JourneyProgress } from '@/types/adventure'

export type Testament = 'old' | 'new'

/** What a finished adventure opens in its own testament and in the other one. */
export const OPENS_SAME = 2
export const OPENS_OTHER = 1

/** The epochs of the time line that belong to the New Testament. */
export const NEW_TESTAMENT_EPOCHS: readonly string[] = ['jesus', 'gemeinde']

export function testamentOf(journeyId: string): Testament {
  const entry = TIMELINE.find((t) => t.id === journeyId)
  return entry && NEW_TESTAMENT_EPOCHS.includes(entry.epoch) ? 'new' : 'old'
}

type ProgressOf = (id: string) => JourneyProgress | undefined

const finished = (journey: Journey, progress: JourneyProgress | undefined) => nextStageIndex(journey, progress) === null
const begun = (progress: JourneyProgress | undefined) => !!progress && Object.keys(progress.stages).length > 0

/** What a child had open or had finished once: starting an adventure again deletes its stars, it must not close anything. */
export interface Kept {
  open: readonly string[]
  finished: readonly string[]
}

/** The adventures that are open: the first ones of each testament, as many as the finished ones have opened, and the begun ones. */
export function openAdventures(list: readonly Journey[], progressOf: ProgressOf, kept?: Kept): Set<string> {
  const chains: Record<Testament, Journey[]> = { old: [], new: [] }
  for (const j of inBibleOrder(list)) chains[testamentOf(j.id)].push(j)
  const done = (side: Testament) => chains[side].filter((j) => finished(j, progressOf(j.id)) || !!kept?.finished.includes(j.id)).length
  const n = { old: done('old'), new: done('new') }
  const slots = {
    old: 1 + OPENS_SAME * n.old + OPENS_OTHER * n.new,
    new: 1 + OPENS_SAME * n.new + OPENS_OTHER * n.old
  }
  // a testament without more adventures hands its share to the other one
  const spare = { old: Math.max(0, slots.old - chains.old.length), new: Math.max(0, slots.new - chains.new.length) }
  const open = new Set<string>()
  for (const j of chains.old.slice(0, slots.old + spare.new)) open.add(j.id)
  for (const j of chains.new.slice(0, slots.new + spare.old)) open.add(j.id)
  for (const j of list) if (begun(progressOf(j.id)) || kept?.open.includes(j.id)) open.add(j.id)
  return open
}

/** What finishing this adventure has opened (for the word at its end). */
export function openedBy(journeyId: string, list: readonly Journey[], progressOf: ProgressOf, kept?: Kept): Journey[] {
  const without: ProgressOf = (id) => (id === journeyId ? undefined : progressOf(id))
  const before = openAdventures(list, without, kept && { open: kept.open, finished: kept.finished.filter((id) => id !== journeyId) })
  const now = openAdventures(list, progressOf, kept)
  return inBibleOrder(list).filter((j) => j.id !== journeyId && now.has(j.id) && !before.has(j.id))
}

/** The first adventure of a testament in this build (where one begins), or `null` when the build has none of it. */
export function firstOf(side: Testament, list: readonly Journey[]): Journey | null {
  return inBibleOrder(list).find((j) => testamentOf(j.id) === side) ?? null
}
