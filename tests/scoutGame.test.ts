import { describe, expect, it } from 'vitest'
import {
  TREES,
  CAMP,
  EDGES,
  FINDINGS,
  PLACES,
  SCOUT_VERSION,
  treeAt,
  botGo,
  botHelp,
  botKnows,
  botSee,
  botSend,
  carryOn,
  distances,
  endTurn,
  ends,
  finishWalk,
  goTo,
  helpCloud,
  helpEagle,
  helpScroll,
  meetDecide,
  moves,
  newScoutGame,
  quest,
  readScoutState,
  report,
  rolled,
  type ScoutMind,
  type ScoutState
} from '@/utils/scoutGame'

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const adjacent = (a: number, b: number) => EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

describe('Die Kundschafter: the map', () => {
  it('has twelve trees for twelve findings, never two next to each other, and every place can be reached', () => {
    expect(TREES).toHaveLength(FINDINGS.length)
    for (const [a, b] of EDGES) expect(treeAt(a) >= 0 && treeAt(b) >= 0).toBe(false)
    expect(distances(CAMP).every((d) => Number.isFinite(d))).toBe(true)
    // no tree is further from the camp than two good walks
    expect(Math.max(...TREES.map((b) => distances(CAMP)[b]!))).toBeLessThanOrEqual(10)
    for (const p of PLACES) {
      expect(p.x).toBeGreaterThan(5)
      expect(p.x).toBeLessThan(95)
      expect(p.y).toBeGreaterThan(5)
      expect(p.y).toBeLessThan(95)
    }
  })
})

describe('Die Kundschafter: walks of exact length', () => {
  it('lists every end of a walk of n steps with the way to it (never turning round within one walk)', () => {
    expect([...ends(CAMP, 1).keys()].sort((a, b) => a - b)).toEqual([1, 25, 26])
    for (const n of [1, 2, 3, 5, 8, 12]) {
      for (const from of [CAMP, 9, 21]) {
        for (const [to, path] of ends(from, n)) {
          expect(path).toHaveLength(n)
          expect(path[n - 1]).toBe(to)
          let before = -1
          let at = from
          for (const node of path) {
            expect(adjacent(at, node)).toBe(true)
            expect(node).not.toBe(before)
            before = at
            at = node
          }
          expect(distances(from)[to]!).toBeLessThanOrEqual(n)
        }
      }
    }
  })
})

describe('Die Kundschafter: the rules (two dice)', () => {
  const at = (s: ScoutState, seat: number, place: number): ScoutState => ({ ...s, seats: s.seats.map((x, i) => (i === seat ? { ...x, at: place } : x)) })
  const toCamp = (s: ScoutState): ScoutState => ({ ...s, phase: 'report' })

  it('mixes what lies under the hiding places and what Moses asks', () => {
    const s = newScoutGame(3, 3, seeded(3))
    expect([...s.under].sort()).toEqual([...FINDINGS].sort())
    expect([...s.quests].sort()).toEqual([...FINDINGS].sort())
    expect(s.seats.map((x) => x.at)).toEqual([CAMP, CAMP, CAMP])
    expect(s.ver).toBe(SCOUT_VERSION)
  })

  it('lets one walk with one die, then with the other: only what ONE die reaches can be tapped', () => {
    const s = rolled(newScoutGame(2, 3), 1, 2)
    expect(s.dice).toEqual([1, 2])
    expect(s.help).toBe(false)
    const m = moves(s)
    const reach = new Set(m.map((x) => x.to))
    expect([...reach].sort((a, b) => a - b)).toEqual([...new Set([...ends(CAMP, 1).keys(), ...ends(CAMP, 2).keys()])].filter((x) => x !== CAMP).sort((a, b) => a - b))
    // every walk uses exactly one die and comes with its way, field by field
    for (const x of m) {
      expect(x.used).toHaveLength(1)
      expect(x.path).toHaveLength(s.dice[x.used[0]!]!)
    }
    expect(m.find((x) => x.to === 1)!.used).toEqual([0])
    // big numbers do not light up the whole map
    expect(moves(rolled(newScoutGame(2, 3), 5, 6)).length).toBeLessThan(PLACES.length / 2)
  })

  it('keeps the other number after a walk with one die, and a look under a hiding place comes first', () => {
    const s = rolled(newScoutGame(2, 3), 3, 5)
    const tree = TREES[0]! // three steps from the camp
    expect(moves(s).find((x) => x.to === tree)!.used).toEqual([0])
    const looking = goTo(s, tree)
    expect(looking.phase).toBe('peek')
    expect(looking.dice).toEqual([5])
    expect(looking.seats[0]!.at).toBe(tree)
    // after the look the 5 can still be walked
    const on = carryOn(looking)
    expect(on.phase).toBe('move')
    expect(on.turn).toBe(0)
    expect(on.dice).toEqual([5])
    // or one stops: then the next one is on turn
    const done = finishWalk(on)
    expect(done.turn).toBe(1)
    expect(done.phase).toBe('roll')
    expect(finishWalk(s)).toBe(s)
  })

  it('walks the second number after the first (the sum, or back again), and "not yet" at the camp keeps the other number', () => {
    const s = rolled(newScoutGame(2, 3), 2, 4)
    const first = moves(s).find((x) => s.dice[x.used[0]!] === 2 && treeAt(x.to) < 0)!
    const mid = goTo(s, first.to)
    expect(mid.phase).toBe('move')
    expect(mid.turn).toBe(0)
    expect(mid.dice).toEqual([4])
    const second = moves(mid)[0]!
    const end = goTo(mid, second.to)
    expect(end.seats[0]!.at).toBe(second.to)
    expect(end.dice).toEqual([])
    // not allowed: a place no single number reaches
    const nowhere = PLACES.map((_, i) => i).find((i) => !moves(s).some((x) => x.to === i) && i !== CAMP)!
    expect(goTo(s, nowhere)).toBe(s)
    // at the camp with a number left: "not yet" lets one walk on
    const atCamp: ScoutState = { ...rolled(newScoutGame(2, 3), 3, 5), dice: [5], phase: 'report' }
    const on = report(atCamp, null).state
    expect(on.phase).toBe('move')
    expect(on.turn).toBe(0)
    expect(on.dice).toEqual([5])
  })

  it("gives help only with two equal numbers: pillar of cloud, eagle's wings, a new scroll", () => {
    const plain = rolled(newScoutGame(2, 3), 2, 5)
    expect(plain.help).toBe(false)
    expect(helpCloud(plain, TREES[3]!)).toBe(plain)
    expect(helpEagle(plain)).toBe(plain)
    expect(helpScroll(plain)).toBe(plain)

    const twin = rolled(newScoutGame(2, 3, seeded(5)), 4, 4)
    expect(twin.help).toBe(true)
    // the cloud: any hiding place; one looks; then it is over
    const cloud = helpCloud(twin, TREES[7]!)
    expect(cloud.phase).toBe('peek')
    expect(cloud.seats[0]!.at).toBe(TREES[7])
    expect(cloud.help).toBe(false)
    expect(carryOn(cloud).turn).toBe(1)
    expect(helpCloud(twin, 1)).toBe(twin) // not a hiding place
    // the eagle: straight to the camp, and to the report when one may
    const away = at(twin, 0, TREES[2]!)
    expect(helpEagle(away).phase).toBe('report')
    expect(helpEagle(away).seats[0]!.at).toBe(CAMP)
    const wrong = { ...away, seats: away.seats.map((x, i) => (i === 0 ? { ...x, mayReport: false } : x)) }
    expect(helpEagle(wrong).turn).toBe(1)
    // the scroll: another thing to look for, the turn passes
    const first = quest(twin)
    const scroll = helpScroll(twin, () => 0)
    expect(quest(scroll)).not.toBe(first)
    expect([...scroll.quests].sort()).toEqual([...twin.quests].sort())
    expect(scroll.turn).toBe(1)
    expect(scroll.phase).toBe('roll')
  })

  it('lets one send another scout back to the camp where the walk ends, or let him be', () => {
    const base = at(newScoutGame(2, 3), 1, 1)
    const s = goTo(rolled(base, 1, 2), 1) // one step: the other scout stands there
    expect(s.dice).toEqual([2])
    const ended = finishWalk(s)
    expect(ended.phase).toBe('meet')
    expect(ended.meet).toEqual([1])
    const sent = meetDecide(ended, true)
    expect(sent.seats[1]!.at).toBe(CAMP)
    expect(sent.turn).toBe(1)
    expect(sent.phase).toBe('roll')
    const spared = meetDecide(ended, false)
    expect(spared.seats[1]!.at).toBe(1)
    // the camp is safe: nobody is sent away from there
    const atCamp = at(rolled(newScoutGame(3, 3), 6, 6), 1, CAMP)
    expect(carryOn({ ...atCamp, dice: [] }).phase).toBe('roll')
  })

  it('takes the report at the camp: right gives the scroll, wrong sends one out again', () => {
    const s = toCamp(newScoutGame(2, 3, seeded(9)))
    const right = report(s, s.under.indexOf(quest(s)))
    expect(right.right).toBe(true)
    expect(right.state.seats[0]!.found).toEqual([quest(s)])
    expect(right.state.quests).toHaveLength(FINDINGS.length - 1)
    const bad = report(s, (s.under.indexOf(quest(s)) + 1) % TREES.length)
    expect(bad.right).toBe(false)
    expect(bad.state.seats[0]!.mayReport).toBe(false)
    expect(report(s, null).state.turn).toBe(1)
    expect(report(s, null).state.phase).toBe('roll')
    const won = report({ ...s, seats: s.seats.map((x, i) => (i === 0 ? { ...x, found: ['figs', 'honey'] } : x)), quests: [...s.quests] }, s.under.indexOf(quest(s)))
    expect(won.state.phase).toBe('over')
    expect(won.state.winner).toBe(0)
    expect(endTurn(s).phase).toBe('roll')
  })

  it('remembers what Lamby has seen, and she goes home when she knows', () => {
    let mind: ScoutMind = {}
    const s = newScoutGame(2, 3, seeded(11))
    mind = botSee(mind, 0, s.under[0]!, 1, () => 0)
    expect(mind[0]).toBe(s.under[0])
    expect(botSee({}, 4, 'figs', 0, () => 0.99)).toEqual({})
    const knows = { ...mind, 5: quest(s) }
    expect(botKnows(s, knows)).toBe(5)
    const far = at(rolled(s, 3, 4), 0, TREES[9]!)
    const step = botGo(far, knows, 1, () => 0.1)
    expect(distances(CAMP)[step]!).toBeLessThan(distances(CAMP)[TREES[9]!]!)
    expect(moves(far).map((x) => x.to)).toContain(step)
  })

  it('has Lamby ask for help only when it is there and sensible, and send back gently', () => {
    const s = newScoutGame(2, 3, seeded(13))
    expect(botHelp(rolled(s, 2, 5), {}, 1, () => 0)).toBeNull()
    const twin = rolled(s, 3, 3)
    const answer = twin.under.indexOf(quest(twin))
    const eagle = botHelp(at(twin, 0, TREES[4]!), { [answer]: quest(twin) }, 1, () => 0)
    expect(eagle).toEqual({ kind: 'eagle' })
    const cloud = botHelp(twin, {}, 1, () => 0)
    expect(cloud && cloud.kind === 'cloud' && treeAt(cloud.place) >= 0).toBe(true)
    expect(botSend(0, () => 0.9)).toBe(false)
    expect(botSend(1, () => 0.1)).toBe(true)
  })

  it('every game of Lambys comes to an end (two to four scouts, all the new rules)', () => {
    for (const players of [2, 3, 4]) {
      const rand = seeded(21 + players)
      let s = newScoutGame(players, 3, rand)
      const minds: ScoutMind[] = s.seats.map(() => ({}))
      let guard = 0
      while (s.phase !== 'over' && guard++ < 20000) {
        const me = s.turn
        const die = () => 1 + Math.floor(rand() * 6)
        if (s.phase === 'roll') s = rolled(s, die(), die())
        else if (s.phase === 'move') {
          const help = botHelp(s, minds[me]!, 0.8, rand)
          if (help?.kind === 'eagle') s = helpEagle(s)
          else if (help?.kind === 'scroll') s = helpScroll(s, rand)
          else if (help?.kind === 'cloud') s = helpCloud(s, help.place)
          else {
            const go = botGo(s, minds[me]!, 0.8, rand)
            s = go >= 0 ? goTo(s, go) : endTurn(s)
          }
        } else if (s.phase === 'peek') {
          const b = treeAt(s.seats[me]!.at)
          minds[me] = botSee(minds[me]!, b, s.under[b]!, 0.8, rand)
          s = carryOn(s)
        } else if (s.phase === 'report') {
          const known = botKnows(s, minds[me]!)
          const asked = quest(s)
          const r = report(s, known)
          // what was reported right, everybody knows
          if (r.right && known !== null) for (const m of minds) m[known] = asked
          s = r.state
        } else if (s.phase === 'meet') s = meetDecide(s, botSend(0.8, rand))
      }
      expect(s.phase).toBe('over')
      expect(s.winner).not.toBeNull()
      expect(s.seats[s.winner!]!.found.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('only takes up a kept round that is whole and of this counting', () => {
    const s = rolled(newScoutGame(2, 3), 2, 3)
    expect(readScoutState(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(readScoutState({ ...s, ver: 1 })).toBeNull()
    expect(readScoutState({ ...s, dice: undefined })).toBeNull()
    expect(readScoutState({ ...s, phase: 'meet', meet: null })).toBeNull()
    expect(readScoutState({ ...s, seats: [s.seats[0]] })).toBeNull()
  })
})
