/**
 * The logic of the three new games of "Josia: Das Buch im Haus des HERRN" (`josia`), without a component (`src/utils/josiaNeu.ts`, `josiaGames.ts`):
 * - `mauerwerk` (Layer by layer): joints, the forbidden places, laying and taking back, dead ends, the solutions (exactly one in each round), the wrong turns (0 and 3), the help;
 * - `herausnehmen` (Take the money out): the free things, the waves, the help, the roll that shows when both covers are gone;
 * - `festtafel` (The feast table): the rule of row and column, the solutions (exactly one), the single-place conclusions, dead places, the help;
 * - the checks of the data (`*Problems`) find nothing in the samples and find what is broken;
 * - the stars.
 */
import { describe, expect, it } from 'vitest'
import {
  feastCandidates,
  feastClear,
  feastConflict,
  feastDead,
  feastFilled,
  feastHint,
  feastPut,
  feastRight,
  feastSingles,
  feastSolve,
  feastStart,
  feastTableProblems,
  moneyCells,
  moneyFree,
  moneyFreeNow,
  moneyHint,
  moneyOutProblems,
  moneyPath,
  moneyPull,
  moneyScrollVisible,
  moneyWaves,
  wallBlindWays,
  wallCanLay,
  wallDone,
  wallFree,
  wallForbidden,
  wallHint,
  wallJoints,
  wallLay,
  wallLeft,
  wallSolutions,
  wallStuck,
  wallUndo,
  wallworkProblems
} from '@/utils/josiaNeu'
import type { FeastTableGame, MoneyOutGame, WallworkGame } from '@/utils/josiaNeu'
import { feastStars, josiaStars, moneyStars, wallStars } from '@/utils/josiaGames'
import { FEAST, MONEY, WALL } from './josiaSamples'

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x))

describe('Layer by layer (mauerwerk): the rule of the joints', () => {
  const [r1, r2] = WALL.rounds as [(typeof WALL.rounds)[0], (typeof WALL.rounds)[0]]

  it('the joints of a row are the places where one piece ends and the next begins (not the end of the wall)', () => {
    expect(wallJoints([2, 2, 2])).toEqual([2, 4])
    expect(wallJoints([1, 3, 2, 1, 1])).toEqual([1, 4, 6, 7])
    expect(wallJoints([6])).toEqual([])
  })

  it('the forbidden places are the joints of the rows next to the gap: round 1 {1, 3}, round 2 {1, 4, 6, 7}', () => {
    expect([...wallForbidden(r1)].sort()).toEqual([1, 3])
    expect([...wallForbidden(r2)].sort()).toEqual([1, 4, 6, 7])
  })

  it('a piece is laid at the next free place from the left; one that would end on a forbidden joint is not taken; the end of the wall is always allowed', () => {
    expect(wallCanLay(r1, [], 2)).toBe(true)
    expect(wallCanLay(r1, [], 1)).toBe(false) // ends at 1
    expect(wallCanLay(r1, [], 3)).toBe(false) // ends at 3
    expect(wallLay(r1, [], 1)).toBeNull()
    expect(wallLay(r1, [], 2)).toEqual([2])
    expect(wallCanLay(r1, [2], 3)).toBe(true) // ends at 5
    expect(wallCanLay(r1, [2, 3], 1)).toBe(true) // ends at 6: the end of the wall
    expect(wallCanLay(r1, [2], 2)).toBe(false) // there is no second piece of length 2 in the pile
    expect(wallCanLay(r1, [2], 7)).toBe(false) // not in the pile
  })

  it('what is left of the pile, how many units are free, and taking back', () => {
    expect(wallLeft(r2, [])).toEqual([1, 2, 2, 3])
    expect(wallLeft(r2, [2, 1])).toEqual([2, 3])
    expect(wallFree(r2, [2, 1])).toBe(5)
    expect(wallUndo([2, 1])).toEqual([2])
    expect(wallUndo([])).toEqual([])
    expect(wallDone(r1, [2, 3, 1])).toBe(true)
    expect(wallDone(r1, [2, 3])).toBe(false)
  })

  it('round 1 has exactly one way (2, 3, 1) and no wrong turn; round 2 has exactly one way (2, 1, 2, 3) and three wrong turns (3; 3, 2; 2, 3)', () => {
    expect(wallSolutions(r1)).toEqual([[2, 3, 1]])
    expect(wallBlindWays(r1)).toBe(0)
    expect(wallSolutions(r2)).toEqual([[2, 1, 2, 3]])
    expect(wallBlindWays(r2)).toBe(3)
  })

  it('a dead end: nothing in the pile can be laid next (3, 2 and 2, 3 in round 2); on the way to the end nothing is stuck', () => {
    expect(wallStuck(r2, [3, 2])).toBe(true)
    expect(wallStuck(r2, [2, 3])).toBe(true)
    expect(wallStuck(r2, [3])).toBe(false) // the dead end comes one piece later
    expect(wallStuck(r2, [2, 1, 2])).toBe(false)
    expect(wallStuck(r2, [2, 1, 2, 3])).toBe(false) // the gap is closed
    expect(wallStuck(r1, [])).toBe(false)
  })

  it('"Help me" shows a piece that is allowed and leads to the end; with no way left it shows nothing (then "One piece back" shines)', () => {
    expect(wallHint(r1, [])).toBe(2)
    expect(wallHint(r1, [2])).toBe(3)
    expect(wallHint(r2, [])).toBe(2)
    expect(wallHint(r2, [2])).toBe(1)
    expect(wallHint(r2, [3])).toBeNull() // from here no way leads to the end
    expect(wallHint(r2, [2, 3])).toBeNull()
    expect(wallHint(r2, [2, 1, 2, 3])).toBeNull() // done
    // following the help from every state that has a way finishes the round
    let laid: number[] = []
    for (let k = 0; k < 8 && !wallDone(r2, laid); k++) laid = wallLay(r2, laid, wallHint(r2, laid)!)!
    expect(laid).toEqual([2, 1, 2, 3])
  })
})

describe('Layer by layer: the check of the data', () => {
  it('the sample has nothing to complain about', () => {
    expect(wallworkProblems(WALL)).toEqual([])
  })

  it('it finds a pile that is too wide, a joint above a joint in two finished rows, two gaps, a second way, and the mason in the opening', () => {
    const bad = (f: (g: WallworkGame) => void): string[] => {
      const g = clone(WALL)
      f(g)
      return wallworkProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.pile = [1, 2, 4]))).not.toEqual([])
    expect(bad((g) => (g.rounds[1]!.rows[3] = [2, 3, 3]))).toEqual(expect.arrayContaining([expect.stringContaining('joint above a joint')]))
    expect(bad((g) => (g.rounds[0]!.rows[0] = 'gap'))).toEqual(expect.arrayContaining([expect.stringContaining('exactly one gap')]))
    expect(bad((g) => (g.rounds[0]!.rows = [[3, 3], [1, 2, 3], 'gap']))).not.toEqual([]) // more than one way or no way
    expect(bad((g) => (g.masonAt = { x: 50, y: 99, w: 13 }))).toEqual(expect.arrayContaining([expect.stringContaining('mason stands in the opening')]))
    expect(bad((g) => (g.rounds[0]!.box = { x: 40, y: 40, w: 6, h: 3 }))).not.toEqual([])
    expect(bad((g) => (g.pieces[2] = ['x']))).toEqual(expect.arrayContaining([expect.stringContaining('piece of length 2')]))
  })
})

describe('Take the money out (herausnehmen): free things and waves', () => {
  const [r1, r2] = MONEY.rounds as [(typeof MONEY.rounds)[0], (typeof MONEY.rounds)[0]]
  const none = new Set<number>()

  it('a bag covers one field, a basket two; the way out is the fields between it and the edge of the chest', () => {
    expect(moneyCells(r2.items[1]!)).toEqual([{ x: 2, y: 4 }, { x: 3, y: 4 }])
    expect(moneyPath(r1, r1.items[0]!)).toEqual([{ x: 3, y: 1 }]) // (2,1) goes right
    expect(moneyPath(r1, r1.items[8]!)).toEqual([{ x: 0, y: 3 }, { x: 1, y: 3 }]) // (2,3) goes left
    expect(moneyPath(r2, r2.items[3]!)).toEqual([{ x: 4, y: 2 }]) // the basket (2,2) goes right, over (4,2)
    expect(moneyPath(r1, r1.items[7]!).length).toBe(3) // (0,3) goes up
  })

  it('at the start three things are free in each round; a thing in the way makes a thing not free; the others are free after they are out', () => {
    expect(moneyFreeNow(r1, none)).toEqual([5, 7, 10])
    expect(moneyFreeNow(r2, none)).toEqual([4, 7, 12])
    expect(moneyFree(r1, none, 0)).toBe(false) // (2,1) goes right, (3,1) lies there
    expect(moneyFree(r1, new Set([3]), 0)).toBe(true) // (3,1) is out
    expect(moneyFree(r1, none, 5)).toBe(true)
    expect(moneyFree(r1, new Set([5]), 5)).toBe(false) // out already
  })

  it('pulling a free thing takes it out; pulling a thing that is not free changes nothing', () => {
    expect([...moneyPull(r1, none, 5)!]).toEqual([5])
    expect(moneyPull(r1, none, 0)).toBeNull()
  })

  it('every round can be emptied by waves: round 1 in 4 waves (3, 3, 3, 2), round 2 in 5 waves (3, 3, 5, 4, 1)', () => {
    expect(moneyWaves(r1).map((w) => w.length)).toEqual([3, 3, 3, 2])
    expect(moneyWaves(r2).map((w) => w.length)).toEqual([3, 3, 5, 4, 1])
    expect(moneyWaves(r1).flat().sort((a, b) => a - b)).toEqual(r1.items.map((_, i) => i))
    expect(moneyWaves(r2).flat().sort((a, b) => a - b)).toEqual(r2.items.map((_, i) => i))
  })

  it('the roll lies under two things (round 1) or one basket (round 2) and shows only when both of its fields are free', () => {
    expect(moneyScrollVisible(r1, none)).toBe(false)
    const [w1, w2, w3, w4] = moneyWaves(r1)
    expect(moneyScrollVisible(r1, new Set([...w1!, ...w2!]))).toBe(false)
    expect(moneyScrollVisible(r1, new Set([...w1!, ...w2!, ...w3!]))).toBe(false) // (1,1) is still on it
    expect(moneyScrollVisible(r1, new Set([...w1!, ...w2!, ...w3!, ...w4!]))).toBe(true)
    const waves2 = moneyWaves(r2)
    expect(moneyScrollVisible(r2, new Set(waves2.slice(0, 3).flat()))).toBe(false)
    expect(moneyScrollVisible(r2, new Set(waves2.slice(0, 4).flat()))).toBe(true) // the basket over it is in wave 4
  })

  it('"Help me" shows a free thing, the one with the most things waiting behind it; following it empties the chest; nothing is left to show at the end', () => {
    for (const r of [r1, r2]) {
      let gone = new Set<number>()
      for (let k = 0; k < 30 && gone.size < r.items.length; k++) {
        const h = moneyHint(r, gone)
        expect(h).not.toBeNull()
        expect(moneyFree(r, gone, h!)).toBe(true)
        gone = new Set([...gone, h!])
      }
      expect(gone.size).toBe(r.items.length)
      expect(moneyHint(r, gone)).toBeNull()
    }
  })
})

describe('Take the money out: the check of the data', () => {
  it('the sample has nothing to complain about', () => {
    expect(moneyOutProblems(MONEY)).toEqual([])
  })

  it('it finds two things on one field, a thing outside the chest, a roll that is not covered, a chest that cannot be emptied, too few free things at the start, and a field that is too small', () => {
    const bad = (f: (g: MoneyOutGame) => void): string[] => {
      const g = clone(MONEY)
      f(g)
      return moneyOutProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.items[1]!.x = 2) && (g.rounds[0]!.items[1]!.y = 1))).toEqual(expect.arrayContaining([expect.stringContaining('share the field')]))
    expect(bad((g) => (g.rounds[0]!.items[0]!.x = 9))).toEqual(expect.arrayContaining([expect.stringContaining('outside the chest')]))
    expect(bad((g) => (g.rounds[0]!.scroll = { x: 0, y: 0 }))).not.toEqual([])
    // two things that block each other for ever: (3,1) R next to (2,1) L ... make a cycle
    expect(
      bad((g) => {
        g.rounds[0]!.items[3] = { kind: 'bag', x: 3, y: 1, w: 1, dir: 'L' }
        g.rounds[0]!.items[0] = { kind: 'bag', x: 2, y: 1, w: 1, dir: 'R' }
      })
    ).toEqual(expect.arrayContaining([expect.stringContaining('cannot be solved')]))
    expect(bad((g) => (g.grid = { x: 12, y: 12, w: 40, h: 40 }))).toEqual(expect.arrayContaining([expect.stringContaining('smaller than 44')]))
    expect(bad((g) => (g.rounds[1]!.items[1]!.w = 1))).not.toEqual([])
  })
})

describe('The feast table (festtafel): the rule of row and column', () => {
  const [r1, r2] = FEAST.rounds as [(typeof FEAST.rounds)[0], (typeof FEAST.rounds)[0]]
  const sol1 = [[2, 3, 1], [3, 1, 2], [1, 2, 3]]
  const sol2 = [[3, 2, 4, 1], [1, 3, 2, 4], [4, 1, 3, 2], [2, 4, 1, 3]]

  it('a kind that already stands in the row or in the column clashes; the place itself is not looked at', () => {
    const g = feastStart(r1)
    expect(feastConflict(g, 0, 0, 1)).toBe('row') // 1 stands at (0,2)
    expect(feastConflict(g, 2, 0, 3)).toBe('col') // 3 stands at (1,0)
    expect(feastConflict(g, 0, 0, 2)).toBeNull()
    expect(feastConflict(g, 0, 2, 1)).toBeNull() // the place itself
  })

  it('putting a kind gives a new table (the old one is not changed), a clash gives null; clearing empties a place', () => {
    const g = feastStart(r1)
    const g2 = feastPut(g, 0, 0, 2)!
    expect(g2[0]![0]).toBe(2)
    expect(g[0]![0]).toBe(0)
    expect(feastPut(g, 0, 0, 1)).toBeNull()
    expect(feastClear(g2, 0, 0)[0]![0]).toBe(0)
  })

  it('both rounds have exactly one solution, and the fixed places do not break the rule', () => {
    expect(feastSolve(r1)).toEqual([sol1])
    expect(feastSolve(r2)).toEqual([sol2])
    expect(feastRight(feastStart(r1), sol1)).toBe(true)
    expect(feastRight(feastStart(r2), sol2)).toBe(true)
  })

  it('every round can be solved by single-place conclusions only (6 and 10 steps), so that "Help me" never comes up empty', () => {
    for (const [r, n] of [[r1, 6], [r2, 10]] as const) {
      let g = feastStart(r)
      let steps = 0
      while (!feastFilled(g)) {
        const s = feastSingles(g)[0]
        expect(s).toBeDefined()
        g = feastPut(g, s!.r, s!.c, s!.food)!
        steps++
      }
      expect(steps).toBe(n)
    }
  })

  it('a place where nothing fits any more is dead (an earlier, allowed move was not the right one); the help then shows nothing', () => {
    const g = feastPut(feastStart(r1), 0, 1, 2)! // allowed, but wrong: the solution has 3 here
    expect(feastCandidates(g, 0, 0)).toEqual([])
    expect(feastDead(g)).toBe(true)
    expect(feastDead(feastStart(r1))).toBe(false)
    expect(feastRight(g, sol1)).toBe(false)
    expect(feastHint(g, sol1)).toBeNull()
  })

  it('"Help me" shows a place with only one possibility and the kind that belongs there; the whole table can be laid by following it', () => {
    for (const [r, sol] of [[r1, sol1], [r2, sol2]] as const) {
      let g = feastStart(r)
      for (let k = 0; k < 30 && !feastFilled(g); k++) {
        const h = feastHint(g, sol)
        expect(h).not.toBeNull()
        expect(sol[h!.r]![h!.c]).toBe(h!.food)
        g = feastPut(g, h!.r, h!.c, h!.food)!
      }
      expect(g).toEqual(sol)
      expect(feastHint(g, sol)).toBeNull()
    }
  })
})

describe('The feast table: the check of the data', () => {
  it('the sample has nothing to complain about', () => {
    expect(feastTableProblems(FEAST)).toEqual([])
  })

  it('it finds a second solution, a fixed place that breaks the rule, a table that is laid already, three lamps, a lamp on the cloth and two foods with one picture', () => {
    const bad = (f: (g: FeastTableGame) => void): string[] => {
      const g = clone(FEAST)
      f(g)
      return feastTableProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.givens = [[0, 0, 1], [3, 0, 0], [0, 0, 0]]))).not.toEqual([])
    expect(bad((g) => (g.rounds[0]!.givens = [[1, 0, 1], [3, 1, 0], [0, 0, 0]]))).toEqual(expect.arrayContaining([expect.stringContaining('breaks the rule')]))
    expect(bad((g) => (g.rounds[0]!.givens = [[2, 3, 1], [3, 1, 2], [1, 2, 3]]))).toEqual(expect.arrayContaining([expect.stringContaining('laid at the start')]))
    expect(bad((g) => g.lamps.spots.pop())).toEqual(expect.arrayContaining([expect.stringContaining('four lamps')]))
    expect(bad((g) => (g.lamps.spots[0] = { x: 20, y: 30 }))).toEqual(expect.arrayContaining([expect.stringContaining('stands on the cloth')]))
    expect(bad((g) => (g.foods[1]!.image = g.foods[0]!.image))).toEqual(expect.arrayContaining([expect.stringContaining('same picture')]))
    expect(bad((g) => (g.grid = { x: 15, y: 17, w: 30, h: 30 }))).toEqual(expect.arrayContaining([expect.stringContaining('smaller than 44')]))
  })
})

describe('the stars of the three games', () => {
  it('up to the soft limit three stars, up to the hard limit two, then one; negative counts are zero', () => {
    expect(josiaStars(0, 2, 4)).toBe(3)
    expect(josiaStars(-3, 2, 4)).toBe(3)
    expect(josiaStars(2, 2, 4)).toBe(3)
    expect(josiaStars(3, 2, 4)).toBe(2)
    expect(josiaStars(4, 2, 4)).toBe(2)
    expect(josiaStars(5, 2, 4)).toBe(1)
  })
  it('mauerwerk 2 and 4, herausnehmen 4 and 8, festtafel 2 and 5', () => {
    expect([0, 2, 3, 4, 5].map(wallStars)).toEqual([3, 3, 2, 2, 1])
    expect([0, 4, 5, 8, 9].map(moneyStars)).toEqual([3, 3, 2, 2, 1])
    expect([0, 2, 3, 5, 6].map(feastStars)).toEqual([3, 3, 2, 2, 1])
  })
})
