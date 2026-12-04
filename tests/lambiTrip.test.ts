/**
 * Anton, 5.12.2026: when Lambi changes her place between the pages it takes some seconds, the farther the longer; whoever swipes there sees her on her way; and
 * when she has arrived she sits or hops about there.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newTrip, pageIndex, seenAt, tripDone, tripPosition, TRIP_MIN_MS, TRIP_PAGE_MS } from '@/utils/lambiTrip'

describe('her way between the pages', () => {
  it('knows where the pages lie, also the pages behind them', () => {
    expect(['app-main', 'app-read', 'app-adventure', 'app-coloring', 'app-profile'].map(pageIndex)).toEqual([0, 1, 2, 3, 4])
    expect(pageIndex('app-books')).toBe(1)
  })

  it('takes longer the farther it is', () => {
    expect(newTrip(0, 'app-read', 0).ms).toBe(TRIP_PAGE_MS)
    expect(newTrip(0, 'app-profile', 0).ms).toBe(4 * TRIP_PAGE_MS)
    expect(newTrip(1, 'app-read', 0).ms).toBeGreaterThanOrEqual(TRIP_MIN_MS)
  })

  it('goes evenly from page to page and ends', () => {
    const way = newTrip(0, 'app-adventure', 1000)
    expect(tripPosition(way, 1000)).toBe(0)
    expect(tripPosition(way, 1000 + way.ms / 2)).toBe(1)
    expect(tripPosition(way, 1000 + way.ms * 2)).toBe(2)
    expect(tripDone(way, 1000 + way.ms - 1)).toBe(false)
    expect(tripDone(way, 1000 + way.ms)).toBe(true)
  })

  it('is seen on every page on the way, from one edge to the other, and nowhere else', () => {
    const way = newTrip(0, 'app-adventure', 0)
    const half = way.ms / 2
    // on the page between: in the middle at half time
    expect(seenAt(way, 1, half)).toBe(0.5)
    expect(seenAt(way, 1, way.ms * 0.3)).toBeCloseTo(0.1)
    expect(seenAt(way, 1, way.ms * 0.7)).toBeCloseTo(0.9)
    expect(seenAt(way, 1, 0)).toBeNull()
    expect(seenAt(way, 3, half)).toBeNull()
    // going back she comes from the right
    const back = newTrip(2, 'app-main', 0)
    expect(seenAt(back, 1, back.ms * 0.3)!).toBeGreaterThan(0.5)
  })

  it('the lamb uses it to come after the child, to jump away, to go home and into her stall', () => {
    const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
    for (const call of ['sendTo(here)', 'sendTo(target, ', 'sendTo(HOME_ROUTE)', "sendTo('app-profile', arrived)"]) expect(guide, call).toContain(call)
    expect(guide).toContain('onTheWay.value) && !modalOpen.value')
  })
})
