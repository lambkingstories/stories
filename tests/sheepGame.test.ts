import { describe, expect, it } from 'vitest'
import {
  BLESSINGS_MAX,
  homeSpot,
  penSpot,
  ringSpot,
  waitSpot,
  wayBox,
  GOAL,
  HOME_PATH,
  isHome,
  startField,
  PEN,
  RING,
  afterRoll,
  botDecide,
  botMove,
  cornerOf,
  decide,
  fieldOf,
  kindOf,
  move,
  movable,
  newSheepGame,
  pass,
  readSheepState,
  rollDie6,
  sheepSpot,
  useBlessing,
  canBless,
  botBlessing,
  type SheepState
} from '@/utils/sheepGame'

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const roll = (s: SheepState, die: number) => afterRoll(s, die).state
/** Puts sheep on given steps (seat by seat). */
const place = (s: SheepState, steps: number[][]): SheepState => ({ ...s, seats: s.seats.map((x, i) => ({ ...x, sheep: steps[i] ?? x.sheep })) })

describe('Schafe im Stall: the rules', () => {
  it('starts with one sheep on the start field, two players opposite each other', () => {
    const s = newSheepGame(2, 3)
    expect(s.seats.map((x) => x.sheep)).toEqual([[0, PEN, PEN], [0, PEN, PEN]])
    expect(s.seats.map((x) => x.corner)).toEqual([0, 2])
    expect(cornerOf(2, 3)).toBe(2)
    expect(newSheepGame(9, 2).seats).toHaveLength(4)
  })

  it('lets a sheep out with a 5 or a 6 only', () => {
    const s = place(newSheepGame(2, 2), [[PEN, PEN]])
    expect(movable(roll(s, 4))).toEqual([])
    expect(afterRoll(s, 4).events).toContain('stuck')
    expect(movable(roll(s, 5))).toEqual([0])
    expect(move(roll(s, 5), 0).state.seats[0]!.sheep).toEqual([0, PEN])
    // two sheep in the pen: tapping the second one works as well
    expect(move(roll(s, 6), 1).state.seats[0]!.sheep).toContain(0)
  })

  it('gives another roll after a 6, twice at most', () => {
    let s = newSheepGame(2, 2)
    for (let i = 0; i < 2; i++) {
      s = move(roll(s, 6), 0).state
      expect(s.turn).toBe(0)
    }
    s = move(roll(s, 6), 0).state
    expect(s.turn).toBe(1)
  })

  it('has the staff, the dove and the spring', () => {
    expect([2, 4, 6].map(kindOf)).toEqual(['dove', 'spring', 'staff'])
    const staff = move(roll(newSheepGame(2, 2), 6), 0)
    expect(staff.events).toContain('staff')
    expect(staff.state.seats[0]!.sheep[0]).toBe(9)
    const dove = move(roll(newSheepGame(2, 2), 2), 0)
    expect(dove.events).toContain('dove')
    expect(dove.state.seats[0]!.blessings).toBe(1)
    expect(move(roll(newSheepGame(2, 2), 4), 0).events).toContain('spring')
  })

  it('lets one spare the other sheep (a blessing) or send it home', () => {
    // seat 1 sits at corner 2 (field 16): its step 19 is field 3
    const s = place(newSheepGame(2, 2), [[0, PEN], [19, PEN]])
    expect(fieldOf(2, 19)).toBe(3)
    const met = move(roll(s, 3), 0)
    expect(met.state.phase).toBe('meet')
    const spared = decide(met.state, 'spare')
    expect(spared.state.seats[0]!.blessings).toBe(1)
    expect(spared.state.seats[1]!.sheep[0]).toBe(19)
    expect(spared.state.turn).toBe(1)
    const sent = decide(met.state, 'send')
    expect(sent.state.seats[1]!.sheep[0]).toBe(PEN)
  })

  it('never sends anybody home at the spring or on a start field', () => {
    const s = place(newSheepGame(2, 2), [[0, PEN], [20, PEN]])
    expect(kindOf(fieldOf(2, 20))).toBe('spring')
    expect(move(roll(s, 4), 0).state.phase).toBe('roll')
  })

  it('needs no exact number into the fold, and the last sheep wins', () => {
    const s = place(newSheepGame(2, 2), [[GOAL, RING + 1]])
    const r = move(roll(s, 6), 1)
    expect(r.state.phase).toBe('over')
    expect(r.state.winner).toBe(0)
    expect(r.events).toContain('win')
  })

  it('comforts with a blessing after two turns without a move', () => {
    let s = place(newSheepGame(2, 2), [[PEN, PEN], [0, PEN]])
    s = pass(roll(s, 1)).state
    s = move(roll(s, 1), 0).state
    const second = pass(roll(s, 2))
    expect(second.events).toContain('comfort')
    expect(second.state.seats[0]!.blessings).toBe(1)
  })

  it('after one round the sheep comes back to its start field and only then goes into its stall', () => {
    // the 32 fields of the way: step 31 is the last one, step RING the start field again, then the own way, then the fold
    let s = place(newSheepGame(3, 2), [[RING - 1, PEN]])
    const gate = move(roll(s, 1), 0).state
    expect(gate.seats[0]!.sheep[0]).toBe(RING)
    expect(isHome(RING)).toBe(false)
    expect(fieldOf(0, RING)).toBe(startField(0))
    // from the gate the next two steps lie on the own way, the third is the fold
    s = place(newSheepGame(3, 2), [[RING, PEN]])
    expect(move(roll(s, 1), 0).state.seats[0]!.sheep[0]).toBe(RING + 1)
    expect(move(roll(s, 3), 0).state.seats[0]!.sheep[0]).toBe(GOAL)
    expect(GOAL).toBe(RING + 1 + HOME_PATH)
    // no sheep of the others is sent back at the gate (it is a start field)
    for (const seats of [3, 4]) {
      const g = place(newSheepGame(seats, 1), [[RING - 2]])
      expect(move(roll(g, 2), 0).state.phase).not.toBe('meet')
    }
  })

  it('a blessing brings a waiting sheep out, also without a 5 or 6 (Anton 22.12.2026)', () => {
    const base: SheepState = { ...newSheepGame(2, 2), seats: newSheepGame(2, 2).seats.map((x) => ({ ...x, blessings: 2 })) }
    const first = roll(place(base, [[3, PEN]]), 2)
    expect(canBless(first)).toBe(true)
    const r = useBlessing(first)
    expect(r.events).toContain('blessOut')
    expect(r.state.seats[0]!.sheep).toEqual([3, 0])
    expect(r.state.seats[0]!.blessings).toBe(1)
    // that was the move of this roll: the next one is on turn
    expect(r.state.turn).toBe(1)
    expect(r.state.phase).toBe('roll')
  })

  it('a blessing also helps when no sheep can walk, but not when the number brings one out anyway or none waits', () => {
    const base: SheepState = { ...newSheepGame(2, 2), seats: newSheepGame(2, 2).seats.map((x) => ({ ...x, blessings: BLESSINGS_MAX })) }
    const stuck = roll(place(base, [[PEN, PEN]]), 1)
    expect(movable(stuck)).toEqual([])
    expect(useBlessing(stuck).state.seats[0]!.sheep).toEqual([0, PEN])
    // a 5 or 6 lets the sheep out without it: the blessing is kept
    expect(canBless(roll(place(base, [[3, PEN]]), 5))).toBe(false)
    expect(canBless(roll(place(base, [[3, PEN]]), 6))).toBe(false)
    // no sheep waits
    const none = roll(place(base, [[3, 5]]), 2)
    expect(canBless(none)).toBe(false)
    expect(useBlessing(none).state).toBe(none)
    // no blessing
    expect(canBless(roll(place(newSheepGame(2, 2), [[3, PEN]]), 2))).toBe(false)
    // only after the roll
    expect(canBless(place(base, [[3, PEN]]))).toBe(false)
  })

  it('Lamby brings a sheep out when it helps, but never instead of getting one home', () => {
    const base: SheepState = { ...newSheepGame(2, 2), seats: newSheepGame(2, 2).seats.map((x) => ({ ...x, blessings: 2 })) }
    expect(botBlessing(roll(place(base, [[3, PEN]]), 2), 1, () => 0)).toBe(true)
    expect(botBlessing(roll(place(base, [[3, PEN]]), 2), 0, () => 0.99)).toBe(false)
    expect(botBlessing(roll(place(base, [[GOAL - 1, PEN]]), 2), 1, () => 0)).toBe(false)
    expect(botBlessing(roll(place(base, [[PEN, PEN]]), 2), 0, () => 0.99)).toBe(true)
    expect(botBlessing(roll(place(base, [[3, PEN]]), 6), 1, () => 0)).toBe(false)
  })

  it('every game of Lambys comes to an end', () => {
    for (const [players, per] of [[2, 2], [3, 3], [4, 4]] as const) {
      const rand = seeded(7 + players)
      let s = newSheepGame(players, per)
      for (let i = 0; i < 6000 && s.phase !== 'over'; i++) {
        if (s.phase === 'roll') s = roll(s, rollDie6(rand))
        else if (s.phase === 'meet') s = decide(s, botDecide(s, 0.7, rand)).state
        else if (botBlessing(s, 0.7, rand)) s = useBlessing(s).state
        else if (movable(s).length) s = move(s, botMove(s, 0.7, rand)).state
        else s = pass(s).state
      }
      expect(s.phase).toBe('over')
      expect(s.seats[s.winner!]!.sheep.every((x) => x === GOAL)).toBe(true)
    }
  })

  it('draws every sheep on the board, two on one spot apart from each other', () => {
    const s = newSheepGame(4, 4)
    s.seats.forEach((x, j) =>
      x.sheep.forEach((_, i) => {
        const p = sheepSpot(s, j, i)
        expect(p.x).toBeGreaterThan(2)
        expect(p.x).toBeLessThan(98)
        expect(p.y).toBeGreaterThan(2)
        expect(p.y).toBeLessThan(98)
      })
    )
    const two = place(newSheepGame(2, 2), [[3, 3]])
    expect(sheepSpot(two, 0, 0)).not.toEqual(sheepSpot(two, 0, 1))
  })

  it('lays the way with round corners, the four pens in the middle and a path from every corner into one', () => {
    for (const aspect of [0.45, 0.62, 0.85, 1.4, 2.2]) {
      const box = wayBox(aspect)
      const way = Array.from({ length: 32 }, (_, i) => ringSpot(i, aspect))
      expect(new Set(way.map((f) => `${f.x.toFixed(2)}/${f.y.toFixed(2)}`)).size).toBe(32)
      for (const f of way) {
        expect(f.x).toBeGreaterThanOrEqual(box.left - 0.01)
        expect(f.x).toBeLessThanOrEqual(box.right + 0.01)
        expect(f.y).toBeGreaterThanOrEqual(box.top - 0.01)
        expect(f.y).toBeLessThanOrEqual(box.bottom + 0.01)
      }
      const starts = [0, 1, 2, 3].map((c) => ringSpot(c * 8, aspect))
      // mirrored, and the corners are round: a start field does not sit in the very corner of the box
      expect(starts[0]!.x + starts[3]!.x).toBeCloseTo(100)
      expect(starts[1]!.x + starts[2]!.x).toBeCloseTo(100)
      expect(starts[0]!.y + starts[1]!.y).toBeCloseTo(100)
      expect(starts[0]!.x).toBeGreaterThan(box.left + 2)
      expect(starts[0]!.y).toBeLessThan(box.bottom - 1)
      for (const c of [0, 1, 2, 3]) {
        const pen = penSpot(c, aspect)
        const start = starts[c]!
        // the pen lies towards its corner, and the own path lies between the two
        expect(Math.sign(pen.x - 50)).toBe(Math.sign(start.x - 50))
        expect(Math.sign(pen.y - 50)).toBe(Math.sign(start.y - 50))
        for (const i of [0, 1]) {
          const h = homeSpot(c, i, aspect)
          expect(Math.abs(h.x - 50)).toBeLessThan(Math.abs(start.x - 50))
          expect(Math.abs(h.x - 50)).toBeGreaterThan(Math.abs(pen.x - 50))
        }
        // the waiting sheep stand outside the way
        const w = waitSpot(c, aspect)
        expect(aspect < 1 ? w.y < box.top || w.y > box.bottom : w.x < box.left || w.x > box.right).toBe(true)
      }
    }
  })

  it('reads a kept round and refuses a broken one', () => {
    expect(readSheepState(newSheepGame(3, 3))).toBeTruthy()
    expect(readSheepState(null)).toBeNull()
    expect(readSheepState({ ...newSheepGame(2, 2), phase: 'over' })).toBeNull()
    expect(readSheepState({ ...newSheepGame(2, 2), turn: 5 })).toBeNull()
  })
})
