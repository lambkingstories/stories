/**
 * Lamby's way from one page to another (Anton 5.12.2026): she is not there at once. The way takes some seconds, the longer the farther; whoever swipes to a page
 * on the way sees her walking across it, and when she has arrived she sits and hops about there. Plain functions without screen and timers.
 * The five main pages lie side by side in the order of the tab bar; a place between them is a number between their positions.
 */
import { routeToNav } from '@/use/useAppNav'
import { TAB_ORDER } from '@/use/useSwipeTabs'

/** How long she needs from one page to the next (ms). */
export const TRIP_PAGE_MS = 4500
/** No way is shorter than this (unless the child would have to wait longer than the limits below). */
export const TRIP_MIN_MS = 3000
/**
 * How long the child waits at most until she is seen on the page he has opened (Anton 6.12.2026): three seconds on the main page, five on every other.
 * The time she needs to set off comes out of it (`COME_DELAY_MAX_MS`), and the rest is the part of her way before she steps into the page.
 */
export const APPEAR_MAIN_MS = 3000
export const APPEAR_OTHER_MS = 5000
/** The most that passes between opening a page and her setting off. */
export const COME_DELAY_MAX_MS = 600
/** A little reserve for the screens that slide. */
const RESERVE_MS = 200

export interface Trip {
  /** Where she started and where she goes (positions in the row of the pages). */
  from: number
  to: number
  /** The screen she goes to. */
  route: string
  start: number
  ms: number
}

/** The row of the pages for her ways: the tabs of the bar, and "Me" at the right end (it left the bar on 8.12.2026, but it is still a place she goes to). */
const PAGE_ROW: readonly string[] = [...TAB_ORDER, 'profile']
/** The place of a screen in the row of the main pages (a page behind a main page lies where that one lies). */
export const pageIndex = (route: string): number => PAGE_ROW.indexOf(routeToNav(route))

/** A way from `from` (a position) to the screen `route`. Within the same page she comes in from the side. */
export function newTrip(from: number, route: string, now: number): Trip {
  const to = pageIndex(route)
  const start = Math.abs(to - from) < 0.05 ? (to > 0 ? to - 0.6 : to + 0.6) : from
  const far = Math.abs(to - start)
  const wanted = Math.max(TRIP_MIN_MS, far * TRIP_PAGE_MS)
  // she is seen from the moment she is within half a page of the page: that part of the way must fit into what is left of the waiting time
  const seenFrom = far > 0.5 ? 1 - 0.5 / far : 0
  const room = (to === 0 ? APPEAR_MAIN_MS : APPEAR_OTHER_MS) - COME_DELAY_MAX_MS - RESERVE_MS
  const ms = seenFrom > 0 ? Math.min(wanted, room / seenFrom) : wanted
  return { from: start, to, route, start: now, ms }
}

/** When (ms after the start) she is first seen on her page. */
export const appearsAfter = (trip: Trip): number => {
  const far = Math.abs(trip.to - trip.from)
  return far > 0.5 ? trip.ms * (1 - 0.5 / far) : 0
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
