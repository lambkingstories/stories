/**
 * The logic of the two new games of "Hiob: Mein Auge hat dich gesehen" (`hiob`), without a component (`src/utils/hiobNeu.ts`, `hiobGames.ts`):
 * - `umfuellen` (Jugs for the meal): fill, empty, pour (nothing is lost, nothing runs over), the shortest way (2 and 6 moves, each the only one), no reachable state is a dead end, the help, the data check;
 * - `brotturm` (The stack of bread for the guests): turning the top loaves, every turn can be turned back, all 24 and 120 orders have a way, the shortest way (3 and 5 turns, each the only one), the settled loaves, the help;
 * - the checks of the data (`*Problems`) find nothing in the samples and find what is broken;
 * - the stars.
 */
import { describe, expect, it } from 'vitest'
import {
  breadAll,
  breadCanFlip,
  breadFlip,
  breadHint,
  breadPlaced,
  breadSettled,
  breadShortestCount,
  breadSolve,
  breadSorted,
  breadTowerProblems,
  decantApply,
  decantDone,
  decantHint,
  decantMoves,
  decantProblems,
  decantReachable,
  decantShortestCount,
  decantSolve,
  decantSource
} from '@/utils/hiobNeu'
import type { BreadTowerGame, DecantGame, DecantMove, DecantState } from '@/utils/hiobNeu'
import { BREAD_STARS, DECANT_STARS, breadStars, decantStars, extraMoves, hiobStars } from '@/utils/hiobGames'
import { BREAD, DECANT } from './hiobSamples'

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x))
const CAPS: [number, number] = [3, 5]

describe('umfuellen (Jugs for the meal)', () => {
  it('fill makes a jug full, empty makes it empty, pour goes on until the one is empty or the other is full; nothing is lost', () => {
    expect(decantApply([0, 0], CAPS, { kind: 'fill', jug: 1 })).toEqual([0, 5])
    expect(decantApply([2, 4], CAPS, { kind: 'fill', jug: 0 })).toEqual([3, 4])
    expect(decantApply([2, 4], CAPS, { kind: 'empty', jug: 1 })).toEqual([2, 0])
    expect(decantApply([0, 5], CAPS, { kind: 'pour', from: 1, to: 0 })).toEqual([3, 2])
    expect(decantApply([3, 4], CAPS, { kind: 'pour', from: 0, to: 1 })).toEqual([2, 5]) // the big jug is full first
    expect(decantApply([1, 1], CAPS, { kind: 'pour', from: 0, to: 1 })).toEqual([0, 2]) // the small jug is empty first
    for (let a = 0; a <= 3; a++)
      for (let b = 0; b <= 5; b++)
        for (const m of decantMoves([a, b], CAPS)) {
          const t = decantApply([a, b], CAPS, m)!
          expect(t[0]).toBeGreaterThanOrEqual(0)
          expect(t[0]).toBeLessThanOrEqual(3)
          expect(t[1]).toBeGreaterThanOrEqual(0)
          expect(t[1]).toBeLessThanOrEqual(5)
          if (m.kind === 'pour') expect(t[0] + t[1], 'a pour loses no water').toBe(a + b)
          // a fill or an empty changes exactly one jug
          if (m.kind !== 'pour') expect((t[0] !== a ? 1 : 0) + (t[1] !== b ? 1 : 0)).toBe(1)
        }
  })

  it('a move that would change nothing is refused (null) and is not in the list of moves; the old state is not changed', () => {
    const s: DecantState = [3, 0]
    expect(decantApply(s, CAPS, { kind: 'fill', jug: 0 })).toBeNull() // full already
    expect(decantApply(s, CAPS, { kind: 'empty', jug: 1 })).toBeNull() // empty already
    expect(decantApply(s, CAPS, { kind: 'pour', from: 1, to: 0 })).toBeNull() // from an empty jug
    expect(decantApply([3, 5], CAPS, { kind: 'pour', from: 0, to: 1 })).toBeNull() // into a full jug
    expect(decantApply(s, CAPS, { kind: 'pour', from: 0, to: 0 })).toBeNull()
    expect(decantMoves(s, CAPS).map((m) => m.kind + (m.kind === 'pour' ? `${m.from}${m.to}` : m.jug))).toEqual(['fill1', 'empty0', 'pour01'])
    expect(s).toEqual([3, 0])
  })

  it('the ring is reached when the big jug holds exactly the target', () => {
    expect(decantDone([0, 2], 2)).toBe(true)
    expect(decantDone([3, 2], 2)).toBe(true)
    expect(decantDone([0, 4], 2)).toBe(false)
  })

  it('round 1 has exactly one shortest way of 2 moves, round 2 exactly one of 6 moves (the ones of SPIELE.md)', () => {
    const w1 = decantSolve([0, 0], CAPS, 2)!
    expect(w1).toEqual([{ kind: 'fill', jug: 1 }, { kind: 'pour', from: 1, to: 0 }])
    expect(decantShortestCount([0, 0], CAPS, 2)).toBe(1)
    const w2 = decantSolve([0, 0], CAPS, 4)!
    expect(w2).toHaveLength(6)
    expect(decantShortestCount([0, 0], CAPS, 4)).toBe(1)
    // the way of SPIELE.md: fill big, big to small, empty small, big to small, fill big, big to small
    const expected: DecantMove[] = [
      { kind: 'fill', jug: 1 },
      { kind: 'pour', from: 1, to: 0 },
      { kind: 'empty', jug: 0 },
      { kind: 'pour', from: 1, to: 0 },
      { kind: 'fill', jug: 1 },
      { kind: 'pour', from: 1, to: 0 }
    ]
    expect(w2).toEqual(expected)
    let s: DecantState = [0, 0]
    const seen: string[] = []
    for (const m of w2) {
      s = decantApply(s, CAPS, m)!
      seen.push(s.join(','))
    }
    expect(seen).toEqual(['0,5', '3,2', '0,2', '2,0', '2,5', '3,4'])
  })

  it('16 states can be reached and from every one of them the ring can be reached (nobody gets stuck)', () => {
    const all = decantReachable(CAPS)
    expect(all).toHaveLength(16)
    for (const target of [2, 4]) for (const st of all) expect(decantSolve(st, CAPS, target), `${st} to ${target}`).not.toBeNull()
  })

  it('"Help me" finds a move from every state, and following it leads to the ring in as many steps as the shortest way', () => {
    for (const st of decantReachable(CAPS)) {
      for (const target of [2, 4]) {
        const h = decantHint(st, CAPS, target)
        if (decantDone(st, target)) expect(h).toBeNull()
        else {
          expect(h).not.toBeNull()
          expect(decantApply(st, CAPS, h!)).not.toBeNull()
          expect([0, 1]).toContain(decantSource(h!))
          // one step along the shortest way shortens it by one
          const t = decantApply(st, CAPS, h!)!
          expect(decantSolve(t, CAPS, target)!.length).toBe(decantSolve(st, CAPS, target)!.length - 1)
        }
      }
    }
  })

  it('the data check finds nothing in the sample and finds what is broken', () => {
    expect(decantProblems(DECANT)).toEqual([])
    const bad = (f: (g: DecantGame) => void): string[] => {
      const g = clone(DECANT)
      f(g)
      return decantProblems(g)
    }
    expect(bad((g) => (g.rounds[1]!.target = 3)).join(' ')).toMatch(/ring sits at cup 4|shortest way/)
    expect(bad((g) => (g.rounds[1]!.best = 5)).join(' ')).toMatch(/data say 5/)
    expect(bad((g) => (g.rounds = g.rounds.slice(0, 1))).join(' ')).toMatch(/two rounds/)
    expect(bad((g) => (g.layout.cols = [30, 20, 30, 20])).join(' ')).toMatch(/narrower than 44|do not fit/)
    expect(bad((g) => (g.layout.cols = [20, 25, 37, 19])).join(' ')).toMatch(/add up/)
    expect(bad((g) => (g.layout.cupW = 5)).join(' ')).toMatch(/cup is narrower/)
    expect(bad((g) => (g.layout.jugW = [21, 40])).join(' ')).toMatch(/wider than its column/)
    expect(bad((g) => (g.layout.cupTop = [60, 60])).join(' ')).toMatch(/reaches into its row of cups/)
    expect(bad((g) => (g.rounds[0]!.hint = '')).join(' ')).toMatch(/no hint/)
    expect(bad((g) => (g.well = '')).join(' ')).toMatch(/pictures of the ring/)
  })

  it('the tap targets (the four columns) are at least 44 pixels wide on a phone and the cups at least 24', () => {
    for (const c of DECANT.layout.cols) expect((c / 100) * 330).toBeGreaterThanOrEqual(44)
    expect((DECANT.layout.cupW / 100) * 330).toBeGreaterThanOrEqual(24)
  })
})

describe('brotturm (The stack of bread for the guests)', () => {
  it('a tap on place k turns the top k loaves over (their order is reversed); a tap on the top loaf changes nothing', () => {
    expect(breadFlip([4, 2, 1, 3], 4)).toEqual([3, 1, 2, 4])
    expect(breadFlip([3, 1, 2, 4], 3)).toEqual([2, 1, 3, 4])
    expect(breadFlip([2, 1, 3, 4], 2)).toEqual([1, 2, 3, 4])
    expect(breadFlip([4, 2, 1, 3], 1)).toEqual([4, 2, 1, 3])
    expect(breadCanFlip([4, 2, 1, 3], 1)).toBe(false)
    expect(breadCanFlip([4, 2, 1, 3], 2)).toBe(true)
    expect(breadCanFlip([4, 2, 1, 3], 5)).toBe(false)
    const s = [4, 2, 1, 3]
    breadFlip(s, 3)
    expect(s).toEqual([4, 2, 1, 3]) // the old stack is not changed
  })

  it('every turn can be turned back by the same turn (so nobody gets stuck)', () => {
    for (const st of [...breadAll(4), ...breadAll(5)]) for (let k = 1; k <= st.length; k++) expect(breadFlip(breadFlip(st, k), k)).toEqual(st)
  })

  it('all 24 orders of four loaves and all 120 of five have a way to the sorted stack', () => {
    expect(breadAll(4)).toHaveLength(24)
    expect(breadAll(5)).toHaveLength(120)
    for (const st of [...breadAll(4), ...breadAll(5)]) expect(breadSolve(st), st.join()).not.toBeNull()
  })

  it('round 1 has exactly one shortest way of 3 turns, round 2 exactly one of 5 turns (the ones of SPIELE.md)', () => {
    expect(breadSolve([4, 2, 1, 3])).toEqual([4, 3, 2])
    expect(breadShortestCount([4, 2, 1, 3])).toBe(1)
    expect(breadSolve([3, 5, 1, 4, 2])).toEqual([4, 3, 5, 3, 4])
    expect(breadShortestCount([3, 5, 1, 4, 2])).toBe(1)
    let s = [3, 5, 1, 4, 2]
    const seen: string[] = []
    for (const k of [4, 3, 5, 3, 4]) {
      s = breadFlip(s, k)
      seen.push(s.join(','))
    }
    expect(seen).toEqual(['4,1,5,3,2', '5,1,4,3,2', '2,3,4,1,5', '4,3,2,1,5', '1,2,3,4,5'])
    expect(breadSorted(s)).toBe(true)
    expect(breadSolve([1, 2, 3, 4])).toEqual([])
  })

  it('the settled loaves are counted from the bottom without a gap; a loaf above a gap does not count', () => {
    expect(breadSettled([4, 2, 1, 3])).toBe(0)
    expect(breadSettled([3, 1, 2, 4])).toBe(1)
    expect(breadPlaced([3, 1, 2, 4])).toEqual([4])
    expect(breadSettled([2, 1, 3, 4])).toBe(2)
    expect(breadSettled([1, 2, 3, 4])).toBe(4)
    expect(breadSettled([2, 1, 4, 3, 5])).toBe(1)
    expect(breadSettled([1, 3, 2, 4, 5])).toBe(2) // 1 on top is in its place, but the gap above 3 and 2 does not let it count
  })

  it('"Help me" finds a turn from every order, and following it shortens the way by one', () => {
    for (const st of [...breadAll(4), ...breadAll(5)]) {
      const h = breadHint(st)
      if (breadSorted(st)) expect(h).toBeNull()
      else {
        expect(h).not.toBeNull()
        expect(breadCanFlip(st, h!)).toBe(true)
        expect(breadSolve(breadFlip(st, h!))!.length).toBe(breadSolve(st)!.length - 1)
      }
    }
  })

  it('the data check finds nothing in the sample and finds what is broken', () => {
    expect(breadTowerProblems(BREAD)).toEqual([])
    const bad = (f: (g: BreadTowerGame) => void): string[] => {
      const g = clone(BREAD)
      f(g)
      return breadTowerProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.stack = [1, 2, 3, 4])).join(' ')).toMatch(/sorted at the start/)
    expect(bad((g) => (g.rounds[0]!.stack = [4, 2, 1, 1])).join(' ')).toMatch(/once each/)
    expect(bad((g) => (g.rounds[1]!.best = 4)).join(' ')).toMatch(/data say 4/)
    expect(bad((g) => (g.layout.pitch = 10)).join(' ')).toMatch(/finger target/)
    expect(bad((g) => (g.layout.boardTop = 40)).join(' ')).toMatch(/leaves the field at the top/)
    expect(bad((g) => (g.layout.boardW = 45)).join(' ')).toMatch(/board is narrower/)
    expect(bad((g) => (g.loaves = g.loaves.slice(0, 4))).join(' ')).toMatch(/five pictures/)
    expect(bad((g) => (g.layout.paddleRest = { x: 90, y: 87 })).join(' ')).toMatch(/paddle leaves/)
  })

  it('every row of the stack is at least 44 pixels high on a phone (five rows fit the field) and the smallest loaf at least 40 pixels wide', () => {
    const fieldH = 330 / (BREAD.ratio ?? 1)
    expect((BREAD.layout.pitch / 100) * fieldH).toBeGreaterThanOrEqual(44)
    expect(BREAD.layout.boardTop - 5 * BREAD.layout.pitch).toBeGreaterThanOrEqual(0)
    expect(((BREAD.layout.loafW * 220) / 540 / 100) * 330).toBeGreaterThanOrEqual(40)
  })
})

describe('the stars', () => {
  it('extra moves are the moves of the last try minus the shortest way, never below zero', () => {
    expect(extraMoves(5, 2)).toBe(3)
    expect(extraMoves(2, 2)).toBe(0)
    expect(extraMoves(1, 2)).toBe(0)
  })
  it('up to the soft limit three stars, up to the hard limit two, then one', () => {
    expect(DECANT_STARS).toEqual([8, 16])
    expect(BREAD_STARS).toEqual([6, 12])
    expect([0, 8, 9, 16, 17, 99].map(decantStars)).toEqual([3, 3, 2, 2, 1, 1])
    expect([0, 6, 7, 12, 13, 99].map(breadStars)).toEqual([3, 3, 2, 2, 1, 1])
    expect(hiobStars(-4, 1, 2)).toBe(3)
  })
})
