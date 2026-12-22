/**
 * The adventures open one after the other (Anton, 22.12.2026). The Old and the New Testament are two chains of their own, each in the order of
 * the time line of the Bible, so a child can begin with Adam and Eve, with Christmas, or go both side by side. An adventure opens when the one
 * before it in the same testament is finished (all its stages; the big quiz is not needed). An adventure the child has already begun stays open.
 * Adventures that are not in this build do not count: the next one that is there follows. The family games use all adventures.
 */
import { TIMELINE } from '@/data/adventures/timeline'
import { inBibleOrder } from '@/utils/continueJourney'
import { nextStageIndex } from '@/utils/adventureScore'
import type { Journey, JourneyProgress } from '@/types/adventure'

export type Testament = 'old' | 'new'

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

/** The adventure that has to be finished before this one opens; `null` when this one is open. */
export function lockedBehind(journeyId: string, list: readonly Journey[], progressOf: ProgressOf, kept?: Kept): Journey | null {
  if (begun(progressOf(journeyId)) || kept?.open.includes(journeyId)) return null
  const side = testamentOf(journeyId)
  const chain = inBibleOrder(list).filter((j) => testamentOf(j.id) === side)
  const at = chain.findIndex((j) => j.id === journeyId)
  if (at <= 0) return null
  const before = chain[at - 1]!
  return finished(before, progressOf(before.id)) || kept?.finished.includes(before.id) ? null : before
}

/** The first adventure of a testament in this build (where one begins), or `null` when the build has none of it. */
export function firstOf(side: Testament, list: readonly Journey[]): Journey | null {
  return inBibleOrder(list).find((j) => testamentOf(j.id) === side) ?? null
}
