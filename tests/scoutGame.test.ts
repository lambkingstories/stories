import { describe, expect, it } from 'vitest'
import {
  BASKETS,
  CAMP,
  EDGES,
  FINDINGS,
  PLACES,
  basketAt,
  botGo,
  botKnows,
  botSee,
  choices,
  distances,
  endTurn,
  goTo,
  newScoutGame,
  quest,
  readScoutState,
  report,
  rolled,
  takeCourage,
  type ScoutMind,
  type ScoutState
} from '@/utils/scoutGame'
import { rollDie6 } from '@/utils/sheepGame'

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

describe('Die Kundschafter: the map', () => {
  it('has twelve baskets for twelve findings, never two next to each other, and every place can be reached', () => {
    expect(BASKETS).toHaveLength(FINDINGS.length)
    for (const [a, b] of EDGES) expect(basketAt(a) >= 0 && basketAt(b) >= 0).toBe(false)
    expect(distances(CAMP).every((d) => Number.isFinite(d))).toBe(true)
    // no basket is further from the camp than a long walk
    expect(Math.max(...BASKETS.map((b) => distances(CAMP)[b]!))).toBeLessThanOrEqual(8)
    for (const p of PLACES) {
      expect(p.x).toBeGreaterThan(5)
      expect(p.x).toBeLessThan(95)
      expect(p.y).toBeGreaterThan(5)
      expect(p.y).toBeLessThan(95)
    }
  })
})

describe('Die Kundschafter: the rules', () => {
  const atCampKnowing = (s: ScoutState): ScoutState => ({ ...s, phase: 'report' })

  it('mixes what lies under the baskets and what Moses asks', () => {
    const s = newScoutGame(3, 3, seeded(3))
    expect([...s.under].sort()).toEqual([...FINDINGS].sort())
    expect([...s.quests].sort()).toEqual([...FINDINGS].sort())
    expect(s.seats.map((x) => x.at)).toEqual([CAMP, CAMP, CAMP])
  })

  it('lets a scout walk up to the number, and with a 6 to any basket', () => {
    const one = rolled(newScoutGame(2, 3), 1)
    expect(choices(one).walk.sort()).toEqual([1, 2, 3])
    expect(choices(one).cloud).toEqual([])
    const six = rolled(newScoutGame(2, 3), 6)
    const all = new Set([...choices(six).walk, ...choices(six).cloud])
    for (const b of BASKETS) expect(all.has(b)).toBe(true)
    expect(goTo(one, 20)).toBe(one)
  })

  it('a basket is looked under, then the next one is on turn', () => {
    const s = goTo(rolled(newScoutGame(2, 3), 6), 6)
    expect(s.phase).toBe('peek')
    expect(endTurn(s).turn).toBe(1)
  })

  it('a right report gives the scroll and a new question, a wrong one sends out again', () => {
    const base = atCampKnowing(newScoutGame(2, 3, seeded(5)))
    const right = base.under.indexOf(quest(base))
    const good = report(base, right)
    expect(good.right).toBe(true)
    expect(good.state.seats[0]!.found).toEqual([quest(base)])
    expect(quest(good.state)).not.toBe(quest(base))
    const bad = report(base, (right + 1) % 12)
    expect(bad.right).toBe(false)
    expect(bad.state.seats[0]!.mayReport).toBe(false)
    // back at the camp without having looked again: no report
    const back = rolled({ ...bad.state, turn: 0, seats: bad.state.seats.map((x) => ({ ...x, at: 2 })) }, 1)
    expect(goTo(back, CAMP).phase).toBe('roll')
    expect(report(base, null).state.turn).toBe(1)
  })

  it('ends when somebody has enough discoveries', () => {
    let s = newScoutGame(2, 3, seeded(9))
    for (let i = 0; i < 3; i++) s = report({ ...s, turn: 0, phase: 'report' }, s.under.indexOf(quest(s))).state
    expect(s.phase).toBe('over')
    expect(s.winner).toBe(0)
  })

  it('courage rolls again, twice at most', () => {
    let s = rolled(newScoutGame(2, 3), 2)
    s = rolled(takeCourage(s), 3)
    s = rolled(takeCourage(s), 4)
    expect(s.seats[0]!.courage).toBe(0)
    expect(takeCourage(s)).toBe(s)
  })

  it('Lamby only knows what she has seen, and every game of hers comes to an end', () => {
    expect(botKnows(newScoutGame(2, 3), {})).toBeNull()
    const rand = seeded(11)
    let s = newScoutGame(2, 3, rand)
    let mind: ScoutMind = {}
    for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
      if (s.phase === 'roll') s = rolled(s, rollDie6(rand))
      else if (s.phase === 'move') s = goTo(s, botGo(s, mind, 0.8, rand))
      else if (s.phase === 'peek') {
        const b = basketAt(s.seats[s.turn]!.at)
        mind = botSee(mind, b, s.under[b]!, 0.8, rand)
        s = endTurn(s)
      } else s = report(s, botKnows(s, mind)).state
    }
    expect(s.phase).toBe('over')
  })

  it('reads a kept round and refuses a broken one', () => {
    expect(readScoutState(newScoutGame(2, 5))).toBeTruthy()
    expect(readScoutState({ ...newScoutGame(2, 3), under: [] })).toBeNull()
    expect(readScoutState({ ...newScoutGame(2, 3), phase: 'over' })).toBeNull()
  })
})
