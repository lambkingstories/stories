/**
 * The logic of the three new games of "Die Heimkehr: Ein neues Haus für den HERRN" (`heimkehr`), without a component (`src/utils/heimkehrNeu.ts`, `heimkehrGames.ts`):
 * - `umladen` (Carry the bowls over): the rule (a big bowl never on a small one), the shortest way (7 and 10 moves, each the only one), no state of three or four bowls is a dead end, the help, the bowls at their final place;
 * - `hebebaum` (The lever): enough force and high enough, the places that work (4 to 6, 4 to 8, only 5), the way the prop must go, the help, the height grows with the place;
 * - `rollenregal` (The roll on the shelf): the clues, exactly one roll fits all of them and every clue is needed, the help in steps (3 to 1 and 6 to 3 to 1), the twins of round 2;
 * - the checks of the data (`*Problems`) find nothing in the samples and find what is broken;
 * - the stars.
 */
import { describe, expect, it } from 'vitest'
import {
  leverHeight,
  leverHigh,
  leverHintPlace,
  leverLiftProblems,
  leverOutcome,
  leverStrong,
  leverWay,
  leverWindow,
  rollShelfProblems,
  shelfCandidates,
  shelfFits,
  shelfLight,
  shelfMatches,
  shelfNextClue,
  shelfPicture,
  shelfSame,
  shelfStepHelp,
  vesselAllStates,
  vesselCanMove,
  vesselDone,
  vesselHint,
  vesselLegal,
  vesselMove,
  vesselMoveProblems,
  vesselPlaced,
  vesselShortestCount,
  vesselSolve
} from '@/utils/heimkehrNeu'
import type { LeverLiftGame, RollShelfGame, VesselMoveGame, VesselStacks } from '@/utils/heimkehrNeu'
import { heimkehrStars, leverStars, shelfStars, vesselStars } from '@/utils/heimkehrGames'
import { LEVER, SHELF, VESSEL } from './heimkehrSamples'

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x))

describe('umladen (Carry the bowls over)', () => {
  const r1 = VESSEL.rounds[0]!
  const r2 = VESSEL.rounds[1]!
  it('only the top bowl moves, and never onto a smaller bowl; an empty place gives nothing to move', () => {
    const s: VesselStacks = [[3, 2, 1], [], []]
    expect(vesselCanMove(s, 0, 2)).toBe(true) // the smallest bowl onto the empty cart
    expect(vesselCanMove(s, 2, 0)).toBe(false) // nothing on the cart
    expect(vesselCanMove(s, 0, 0)).toBe(false)
    const t = vesselMove(s, 0, 2)!
    expect(t).toEqual([[3, 2], [], [1]])
    expect(s).toEqual([[3, 2, 1], [], []]) // the old state is not changed
    expect(vesselCanMove(t, 0, 2)).toBe(false) // bowl 2 onto bowl 1: big on small
    expect(vesselMove(t, 0, 2)).toBeNull()
    expect(vesselCanMove(t, 2, 0)).toBe(true) // the small one back onto the bigger one
    expect(vesselCanMove(t, 0, 1)).toBe(true)
  })

  it('round 1: three bowls on the table, exactly one shortest way of seven moves; round 2: four bowls spread out, exactly one shortest way of ten moves', () => {
    expect(vesselSolve(r1.stacks, 2, 3)).toEqual([[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]])
    expect(vesselSolve(r2.stacks, 2, 4)).toEqual([[2, 1], [0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [1, 2], [0, 1], [0, 2], [1, 2]])
    expect(vesselShortestCount(r1.stacks, 2, 3)).toBe(1)
    expect(vesselShortestCount(r2.stacks, 2, 4)).toBe(1)
    expect(vesselSolve([[], [], [3, 2, 1]], 2, 3)).toEqual([])
    expect(vesselDone([[], [], [3, 2, 1]], 2, 3)).toBe(true)
    expect(vesselDone(r1.stacks, 2, 3)).toBe(false)
  })

  it('no state of three or four bowls is a dead end: from every legal state the goal can be reached', () => {
    for (const size of [3, 4]) {
      const states = vesselAllStates(size)
      expect(states).toHaveLength(3 ** size)
      for (const s of states) {
        expect(vesselLegal(s)).toBe(true)
        const way = vesselSolve(s, 2, size)
        expect(way, JSON.stringify(s)).not.toBeNull()
        expect(way!.length).toBeLessThanOrEqual(2 ** size - 1)
      }
    }
    expect(vesselSolve([[1, 2], [], []], 2, 2)).toBeNull() // an illegal state has no way
  })

  it('the help leads to the goal in as many steps as the shortest way, from the start and from any state on the way', () => {
    for (const r of VESSEL.rounds) {
      let s = r.stacks
      let n = 0
      while (!vesselDone(s, r.goal, r.size)) {
        const h = vesselHint(s, r.goal, r.size)!
        s = vesselMove(s, h[0], h[1])!
        n++
        expect(n).toBeLessThan(40)
      }
      expect(n).toBe(vesselSolve(r.stacks, r.goal, r.size)!.length)
      expect(vesselHint(s, r.goal, r.size)).toBeNull()
    }
  })

  it('a bowl counts when it lies at its final place: on the cart with every bigger bowl under it (a small bowl above a gap does not count)', () => {
    expect(vesselPlaced(r1.stacks, 2, 3)).toEqual([])
    expect(vesselPlaced(r2.stacks, 2, 4)).toEqual([]) // the second smallest bowl on the cart: the two bigger ones are missing
    expect(vesselPlaced([[2, 1], [], [3]], 2, 3)).toEqual([3])
    expect(vesselPlaced([[1], [], [3, 2]], 2, 3)).toEqual([3, 2])
    expect(vesselPlaced([[], [], [3, 2, 1]], 2, 3)).toEqual([3, 2, 1])
    expect(vesselPlaced([[3], [], [2, 1]], 2, 3)).toEqual([])
  })

  it('the samples pass the check; the check finds what is broken', () => {
    expect(vesselMoveProblems(VESSEL)).toEqual([])
    const bad = (f: (g: VesselMoveGame) => void) => {
      const g = clone(VESSEL)
      f(g)
      return vesselMoveProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.stacks = [[1, 2, 3], [], []])).join()).toContain('big bowl lies on a small one')
    expect(bad((g) => (g.rounds[1]!.stacks = [[4], [3], [2, 1]])).join()).toContain('shortest way')
    expect(bad((g) => (g.rounds[1]!.stacks = [[], [], [4, 3, 2, 1]])).join()).toContain('solved at the start')
    expect(bad((g) => (g.rounds[0]!.stacks = [[3, 2], [], [1]])).join()).toContain('moves')
    expect(bad((g) => g.bowls.pop()).join()).toContain('four pictures')
    expect(bad((g) => (g.layout.placeW = 20)).join()).toContain('narrower than 100')
    expect(bad((g) => (g.layout.stackW = 20)).join()).toContain('smallest bowl is narrower')
    expect(bad((g) => (g.layout.surface = [20, 20, 20])).join()).toContain('leave the field')
    expect(bad((g) => (g.layout.at = [50, 17, 83])).join()).toContain('left to right')
    expect(bad((g) => g.rounds.pop()).join()).toContain('two rounds')
    expect(bad((g) => (g.rounds[0]!.hint = '')).join()).toContain('no hint')
  })
})

describe('hebebaum (The lever)', () => {
  const [mittel] = LEVER.rounds[0]!.stones
  const [flach, gross] = LEVER.rounds[1]!.stones
  it('the builders must manage it (weight x place <= strength x (10 - place)) and the block must rise high enough (push x place >= need x (10 - place))', () => {
    expect(leverStrong(LEVER, mittel!, 6)).toBe(true) // 2 x 6 = 12 <= 4 x 4
    expect(leverStrong(LEVER, mittel!, 7)).toBe(false) // 14 > 12
    expect(leverHigh(LEVER, mittel!, 4)).toBe(true) // 4 x 4 = 16 >= 2 x 6
    expect(leverHigh(LEVER, mittel!, 3)).toBe(false) // 12 < 14
    expect(leverOutcome(LEVER, mittel!, 3)).toBe('low')
    expect(leverOutcome(LEVER, mittel!, 5)).toBe('ok')
    expect(leverOutcome(LEVER, mittel!, 8)).toBe('heavy')
    expect(leverHeight(LEVER, 5)).toBe(4)
    expect(leverHeight(LEVER, 1)).toBeCloseTo(4 / 9, 5)
  })

  it('the places that work: 4 to 6 for the middle block, 4 to 8 for the flat one, only 5 for the big one (the foundation stone); no place works for nothing', () => {
    expect(leverWindow(LEVER, mittel!)).toEqual([4, 5, 6])
    expect(leverWindow(LEVER, flach!)).toEqual([4, 5, 6, 7, 8])
    expect(leverWindow(LEVER, gross!)).toEqual([5])
    expect(leverOutcome(LEVER, gross!, 4)).toBe('low')
    expect(leverOutcome(LEVER, gross!, 6)).toBe('heavy')
    expect(leverOutcome(LEVER, flach!, 9)).toBe('heavy')
  })

  it('below the places that work only "not high enough", above them only "too heavy", never both; the height and the weight grow with the place', () => {
    for (const st of [mittel!, flach!, gross!]) {
      const win = leverWindow(LEVER, st)
      for (let p = 1; p < 10; p++) {
        const o = leverOutcome(LEVER, st, p)
        if (p < win[0]!) expect(o).toBe('low')
        else if (p > win[win.length - 1]!) expect(o).toBe('heavy')
        else expect(o).toBe('ok')
      }
    }
    for (let p = 2; p < 10; p++) expect(leverHeight(LEVER, p)).toBeGreaterThan(leverHeight(LEVER, p - 1))
  })

  it('the start of the prop never works, and the way to go is the right one; the help finds the nearest place that works', () => {
    for (const st of [mittel!, flach!, gross!]) expect(leverWindow(LEVER, st)).not.toContain(st.start)
    expect(leverWay(LEVER, mittel!, 2)).toBe(1) // not high enough: farther away
    expect(leverWay(LEVER, flach!, 9)).toBe(-1) // too heavy: closer
    expect(leverWay(LEVER, gross!, 5)).toBe(0)
    expect(leverHintPlace(LEVER, mittel!, 2)).toBe(4)
    expect(leverHintPlace(LEVER, flach!, 9)).toBe(8)
    expect(leverHintPlace(LEVER, gross!, 3)).toBe(5)
    expect(leverHintPlace(LEVER, mittel!, 5)).toBe(5)
    expect(mittel!.direction).toBe(true)
    expect(flach!.direction).toBe(false)
    expect(gross!.direction).toBe(false)
  })

  it('the samples pass the check; the check finds what is broken', () => {
    expect(leverLiftProblems(LEVER)).toEqual([])
    const bad = (f: (g: LeverLiftGame) => void) => {
      const g = clone(LEVER)
      f(g)
      return leverLiftProblems(g)
    }
    expect(bad((g) => (g.rounds[0]!.stones[0]!.start = 5)).join()).toContain('start already works')
    expect(bad((g) => (g.strength = 1)).join()).toContain('no place works')
    expect(bad((g) => (g.strength = 100)).join()).toContain('wanted')
    expect(bad((g) => (g.rounds[1]!.stones[1]!.weight = 1)).join()).toContain('wanted')
    expect(bad((g) => (g.length = 8)).join()).toContain('10 units')
    expect(bad((g) => (g.layout.beamX = 60)).join()).toContain('beam lies outside')
    expect(bad((g) => (g.layout.menX = 20)).join()).toContain('builders')
    expect(bad((g) => g.rounds.pop()).join()).toContain('two rounds')
    expect(bad((g) => (g.rounds[0]!.stones[0]!.direction = false)).join()).toContain('direction')
    expect(bad((g) => (g.rounds[0]!.hint = '')).join()).toContain('no hint')
  })
})

describe('rollenregal (The roll on the shelf)', () => {
  const [r1, r2] = SHELF.rounds as [RollShelfGame['rounds'][0], RollShelfGame['rounds'][0]]
  it('a clue matches by age, thickness, seal or row (not in the top row)', () => {
    const roll = { old: true, thick: false, seal: false }
    expect(shelfMatches(roll, 0, 3, { kind: 'old', value: true })).toBe(true)
    expect(shelfMatches(roll, 0, 3, { kind: 'old', value: false })).toBe(false)
    expect(shelfMatches(roll, 0, 3, { kind: 'thick', value: false })).toBe(true)
    expect(shelfMatches(roll, 0, 3, { kind: 'seal', value: true })).toBe(false)
    expect(shelfMatches(roll, 2, 3, { kind: 'notRow', row: 0 })).toBe(false) // niche 2 of 3 columns is in the top row
    expect(shelfMatches(roll, 3, 3, { kind: 'notRow', row: 0 })).toBe(true)
  })

  it('in each round exactly one roll fits every clue, it is the target, and every clue is needed (without it several fit)', () => {
    for (const r of [r1, r2]) {
      expect(shelfCandidates(r, r.clues)).toEqual([r.target])
      expect(shelfFits(r, r.target)).toBe(true)
      r.clues.forEach((_, k) => expect(shelfCandidates(r, r.clues.filter((__, j) => j !== k)).length, `without clue ${k + 1}`).toBeGreaterThanOrEqual(2))
      r.rolls.forEach((_, i) => expect(shelfFits(r, i)).toBe(i === r.target))
    }
    expect(r1.target).toBe(1)
    expect(r2.target).toBe(5)
    expect(shelfCandidates(r1, r1.clues.slice(0, 1)).length).toBe(3)
    expect(shelfCandidates(r2, r2.clues.filter((_, k) => k !== 2)).length).toBe(3)
  })

  it('the help goes clue by clue: 3 to 1 in round 1, 6 to 3 to 1 in round 2; the next clue is the first one not applied yet', () => {
    expect([0, 1].map((k) => shelfLight(r1, [0, 1].slice(0, k + 1)).length)).toEqual([3, 1])
    expect([0, 1, 2].map((k) => shelfLight(r2, [0, 1, 2].slice(0, k + 1)).length)).toEqual([6, 3, 1])
    expect(shelfLight(r2, [])).toHaveLength(12) // nothing applied: nothing dark
    expect(shelfStepHelp(r1, 0)).toHaveLength(3)
    expect(shelfStepHelp(r1, 1)).toHaveLength(2)
    expect(shelfStepHelp(r2, 0)).toHaveLength(6)
    expect(shelfStepHelp(r2, 1)).toHaveLength(3)
    expect(shelfStepHelp(r2, 2)).toHaveLength(2)
    expect(shelfNextClue(r2, [])).toBe(0)
    expect(shelfNextClue(r2, [0])).toBe(1)
    expect(shelfNextClue(r2, [0, 2])).toBe(1)
    expect(shelfNextClue(r2, [0, 1, 2])).toBeNull()
  })

  it('round 2 has twins (the roll that is looked for and another one in the top row) that only the clue about the row tells apart; no two neighbours look the same', () => {
    const twin = r2.rolls.findIndex((x, i) => i !== r2.target && shelfSame(x, r2.rolls[r2.target]!))
    expect(twin).toBeGreaterThanOrEqual(0)
    expect(Math.floor(twin / r2.cols)).toBe(0)
    expect(Math.floor(r2.target / r2.cols)).toBe(1)
    for (const r of [r1, r2])
      r.rolls.forEach((a, k) => {
        if (k % r.cols < r.cols - 1) expect(shelfSame(a, r.rolls[k + 1]!)).toBe(false)
        if (k + r.cols < r.rolls.length) expect(shelfSame(a, r.rolls[k + r.cols]!)).toBe(false)
      })
    expect(r1.tool).toBe(true)
    expect(r2.tool).toBe(false)
  })

  it('the picture of a roll follows age and thickness', () => {
    expect(shelfPicture(SHELF, { old: false, thick: false, seal: true })).toBe(SHELF.rolls.newThin)
    expect(shelfPicture(SHELF, { old: false, thick: true, seal: false })).toBe(SHELF.rolls.newThick)
    expect(shelfPicture(SHELF, { old: true, thick: false, seal: false })).toBe(SHELF.rolls.oldThin)
    expect(shelfPicture(SHELF, { old: true, thick: true, seal: true })).toBe(SHELF.rolls.oldThick)
  })

  it('the samples pass the check; the check finds what is broken', () => {
    expect(rollShelfProblems(SHELF)).toEqual([])
    const bad = (f: (g: RollShelfGame) => void) => {
      const g = clone(SHELF)
      f(g)
      return rollShelfProblems(g)
    }
    expect(bad((g) => g.rounds[0]!.clues.pop()).join()).toContain('clues')
    expect(bad((g) => (g.rounds[1]!.target = 6)).join()).toContain('fit every clue')
    expect(bad((g) => (g.rounds[0]!.rolls[0] = { old: true, thick: false, seal: false })).join()).toContain('fit every clue')
    expect(bad((g) => (g.rounds[0]!.rolls[2] = { old: true, thick: false, seal: false })).join()).toContain('look the same')
    expect(bad((g) => (g.rounds[0]!.tool = false)).join()).toContain('tool')
    expect(bad((g) => (g.rounds[1]!.tool = true)).join()).toContain('tool')
    expect(bad((g) => (g.rounds[1]!.box = { x: 40, y: 40, w: 20, h: 20 })).join()).toContain('44 wanted')
    expect(bad((g) => (g.rounds[1]!.box = { x: 60, y: 10, w: 60, h: 60 })).join()).toContain('outside')
    expect(bad((g) => g.rounds[1]!.clues.pop()).join()).toContain('clues')
    expect(bad((g) => g.rounds.pop()).join()).toContain('two rounds')
    expect(bad((g) => (g.layout.rollW = 20)).join()).toContain('width of a roll')
    expect(bad((g) => (g.rounds[0]!.hint = '')).join()).toContain('no hint')
    expect(bad((g) => (g.rounds[1]!.rolls[2] = { old: true, thick: false, seal: true })).join()).not.toBe('')
  })
})

describe('the stars', () => {
  it('up to `soft` mistakes three stars, up to `hard` two, then one; never below zero', () => {
    expect([0, 4, 5, 8, 9, 30].map((m) => vesselStars(m))).toEqual([3, 3, 2, 2, 1, 1])
    expect([0, 5, 6, 9, 10].map((m) => leverStars(m))).toEqual([3, 3, 2, 2, 1])
    expect([0, 1, 2, 3, 4].map((m) => shelfStars(m))).toEqual([3, 3, 2, 2, 1])
    expect(heimkehrStars(-3, 1, 2)).toBe(3)
  })
})
