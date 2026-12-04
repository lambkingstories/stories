/**
 * Lambi's way from one page to another (Anton 5.12.2026): she is not there at once. The way takes some seconds, the longer the farther; whoever swipes to a page
 * on the way sees her walking across it, and when she has arrived she sits and hops about there. Plain functions without screen and timers.
 * The five main pages lie side by side in the order of the tab bar; a place between them is a number between their positions.
 */
import { routeToNav } from '@/use/useAppNav'
import { TAB_ORDER } from '@/use/useSwipeTabs'

/** How long she needs from one page to the next (ms). */
export const TRIP_PAGE_MS = 4500
/** No way is shorter than this. */
export const TRIP_MIN_MS = 3000

export interface Trip {
  /** Where she started and where she goes (positions in the row of the pages). */
  from: number
  to: number
  /** The screen she goes to. */
  route: string
  start: number
  ms: number
}

/** The place of a screen in the row of the main pages (a page behind a main page lies where that one lies). */
export const pageIndex = (route: string): number => TAB_ORDER.indexOf(routeToNav(route))

/** A way from `from` (a position) to the screen `route`. Within the same page she comes in from the side. */
export function newTrip(from: number, route: string, now: number): Trip {
  const to = pageIndex(route)
  const start = Math.abs(to - from) < 0.05 ? (to > 0 ? to - 0.6 : to + 0.6) : from
  return { from: start, to, route, start: now, ms: Math.max(TRIP_MIN_MS, Math.abs(to - start) * TRIP_PAGE_MS) }
}

export function tripPosition(trip: Trip, now: number): number {
  const share = Math.min(1, Math.max(0, (now - trip.start) / trip.ms))
  return trip.from + (trip.to - trip.from) * share
}

export const tripDone = (trip: Trip, now: number): boolean => now - trip.start >= trip.ms

/** Where she is seen on the page at `page`: the share of its width (0 = left edge, 0.5 = middle, 1 = right edge), or `null` while she is not there. */
export function seenAt(trip: Trip, page: number, now: number): number | null {
  const offset = tripPosition(trip, now) - page
  return Math.abs(offset) > 0.5 ? null : offset + 0.5
}
