/**
 * "Lamby notices what you do" (Anton 10.12.2026): when something has happened (a stage, a whole adventure, a story, a picture, a puzzle, a game),
 * the app tells her here, and she says one sentence about it as soon as the child can see her again. Only the newest or the bigger thing is kept,
 * only for a few minutes, only in this visit; nothing is sent anywhere. Never about mistakes.
 */
export type LambiNotice = 'journey' | 'stage' | 'story' | 'puzzle' | 'painted' | 'back' | 'game'

/** The bigger thing wins when two are waiting. */
const WEIGHT: Record<LambiNotice, number> = { journey: 6, stage: 5, story: 4, puzzle: 4, painted: 3, back: 2, game: 1 }
/** After this long it is no news any more. */
export const NOTICE_FRESH_MS = 10 * 60 * 1000
/** The same kind of thing is not remarked on twice within this time (a painting is saved again and again). */
export const NOTICE_AGAIN_MS = 4 * 60 * 1000

let waiting: { kind: LambiNotice; at: number } | null = null
const said = new Map<LambiNotice, number>()

export function noticeLambi(kind: LambiNotice, now: number = Date.now()): void {
  if (now - (said.get(kind) ?? -NOTICE_AGAIN_MS) < NOTICE_AGAIN_MS) return
  if (waiting && now - waiting.at < NOTICE_FRESH_MS && WEIGHT[waiting.kind] > WEIGHT[kind]) return
  waiting = { kind, at: now }
}

/** What is waiting to be said (or null). With `only`, other things stay where they are. */
export function takeNotice(now: number = Date.now(), only?: readonly LambiNotice[]): LambiNotice | null {
  if (!waiting) return null
  if (now - waiting.at >= NOTICE_FRESH_MS) {
    waiting = null
    return null
  }
  const { kind } = waiting
  if (only && !only.includes(kind)) return null
  waiting = null
  said.set(kind, now)
  return kind
}

const VISIT_KEY = 'lk-lambi-visit-v1'
const AWAY_MS = 4 * 24 * 60 * 60 * 1000

/** Called when the app starts: after some days away she is glad to see the child again. */
export function noteVisit(now: number = Date.now()): void {
  try {
    const last = Number(localStorage.getItem(VISIT_KEY))
    if (Number.isFinite(last) && last > 0 && now - last >= AWAY_MS) noticeLambi('back', now)
    localStorage.setItem(VISIT_KEY, String(now))
  } catch {
    // without memory she does not know
  }
}

/** For the tests. */
export function resetNotices(): void {
  waiting = null
  said.clear()
}
