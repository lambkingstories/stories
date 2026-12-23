/**
 * Which adventures are closed for this child right now: behind Plus (only while Plus exists) or not yet their turn (see `utils/adventureChain`).
 * Used by every place that opens an adventure, so that all of them say the same.
 */
import { ref } from 'vue'
import { journeys } from '@/data/adventures'
import useAdventure from '@/use/useAdventure'
import { isJourneyPlusLocked } from '@/utils/adventureAccess'
import { openAdventures, openedBy, type Kept } from '@/utils/adventureChain'
import { nextStageIndex } from '@/utils/adventureScore'

const KEPT_KEY = 'lk-adventure-kept-v1'
/** Counted up on every change, so that a computed that asks `isWaiting` asks again. */
const changes = ref(0)
function kept(): Kept {
  void changes.value
  try {
    const raw = JSON.parse(localStorage.getItem(KEPT_KEY) ?? 'null') as Partial<Kept> | null
    return { open: Array.isArray(raw?.open) ? raw.open : [], finished: Array.isArray(raw?.finished) ? raw.finished : [] }
  } catch {
    return { open: [], finished: [] }
  }
}

export default function useAdventureLock() {
  const adv = useAdventure()
  /** Not yet open (reactive inside a computed: it reads the progress). Ids that are not in this build never wait. */
  const isWaiting = (journeyId: string) => journeys.some((j) => j.id === journeyId) && !openAdventures(journeys, adv.progressOf, kept()).has(journeyId)
  const isClosed = (journeyId: string) => isJourneyPlusLocked(journeyId) || isWaiting(journeyId)
  /** What finishing this adventure has opened. */
  const openedByFinishing = (journeyId: string) => openedBy(journeyId, journeys, adv.progressOf, kept())
  /** Before an open adventure is started again: it stays open, and a finished one still counts for the adventure after it. */
  function keepWhatIsOpen(journeyId: string) {
    const journey = journeys.find((j) => j.id === journeyId)
    if (!journey) return
    const before = kept()
    const done = nextStageIndex(journey, adv.progressOf(journeyId)) === null
    const next: Kept = { open: [...new Set([...before.open, journeyId])], finished: done ? [...new Set([...before.finished, journeyId])] : before.finished }
    try {
      localStorage.setItem(KEPT_KEY, JSON.stringify(next))
    } catch {
      // not remembered in a private window
    }
    changes.value++
  }
  return { isWaiting, isClosed, keepWhatIsOpen, openedByFinishing }
}
