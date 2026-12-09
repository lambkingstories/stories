/**
 * The free time (Anton, 9.12.2026): for the first weeks after the start everything that belongs to Lamby Plus is open for everybody, so that
 * many families see the app and rate it. The end is one fixed day for all (`VITE_FREE_UNTIL=2027-02-28` in the store workflows): a new
 * installation does not start it again, and nothing has to be remembered per device. Without the flag there is no free time (tests, the web).
 *
 * The clock of the phone can be turned back by hand, so the latest time the app has seen is kept and the time never goes back below it.
 * (That is all the protection this needs: it is a children's app, and the free time ends for everybody on the same day.)
 */
const SEEN_KEY = 'lk-time-seen-v1'

/** The last moment of the day named in `VITE_FREE_UNTIL` (local time), or `null` when there is no free time in this build. */
export function freeUntil(value: unknown = import.meta.env.VITE_FREE_UNTIL): number | null {
  if (typeof value !== 'string') return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!m) return null
  const end = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999).getTime()
  return Number.isFinite(end) ? end : null
}

/** The time of now, never earlier than the latest time this device has already seen. */
export function trustedNow(): number {
  const now = Date.now()
  let seen = 0
  try {
    seen = Number(localStorage.getItem(SEEN_KEY)) || 0
  } catch {
    // no storage: the clock of the device has to do
  }
  const latest = Math.max(now, seen)
  if (latest > seen) {
    try {
      localStorage.setItem(SEEN_KEY, String(latest))
    } catch {
      // no storage
    }
  }
  return latest
}

/** True while the free time of this build has not ended. */
export function freePeriodRunning(value: unknown = import.meta.env.VITE_FREE_UNTIL): boolean {
  const end = freeUntil(value)
  return end !== null && trustedNow() <= end
}
