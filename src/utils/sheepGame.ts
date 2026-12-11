/**
 * "Alle Schafe heim" (Anton 10.12.2026): the shepherds bring their sheep home. The pure rules, so they can be tested; the screen is
 * `views/app/AppFamilySheepView.vue`. An own game with an own board and own rules (the way goes round as a rectangle, not as a cross).
 *
 * A way of 32 fields goes round the meadow. Every shepherd has a pasture, a start field on the way, two fields of their own that lead inward,
 * and the fold in the middle. One sheep stands on the start field from the beginning; the others come out with a 5 or a 6. A 6 gives another
 * roll (twice at most). On another sheep one may send it home to its pasture, or spare it and get a blessing; a blessing lets one roll again.
 * Special fields: the spring (nobody is sent away there), the shepherd's staff (three fields further), the dove (a blessing). No exact number
 * is needed to get into the fold. Whoever has all sheep in the fold first has won.
 */
export const RING = 32
/** The two fields of one's own way inward. */
export const HOME_PATH = 2
/** From this many steps on a sheep is in the fold. */
export const GOAL = RING + HOME_PATH
export const PEN = -1
export const SHEEP_CHOICES = [2, 3, 4] as const
export const SHEEP_PLAYERS_MIN = 2
export const SHEEP_PLAYERS_MAX = 4
export const BLESSINGS_MAX = 3
export const EXTRA_ROLLS_MAX = 2
export const STAFF_STEPS = 3

export type FieldKind = 'start' | 'plain' | 'dove' | 'spring' | 'staff'
/** The eight fields of a quarter of the way, from a start field on. */
const QUARTER: FieldKind[] = ['start', 'plain', 'dove', 'plain', 'spring', 'plain', 'staff', 'plain']
export const kindOf = (field: number): FieldKind => QUARTER[((field % 8) + 8) % 8]!

/** Which corner of the board a seat has: two players sit opposite each other. */
export function cornerOf(seat: number, players: number): number {
  if (players === 2) return seat === 0 ? 0 : 2
  return seat % 4
}
export const startField = (corner: number): number => corner * 8
/** The field of the round way a sheep stands on (only for sheep on the way, 0 <= steps < RING). */
export const fieldOf = (corner: number, steps: number): number => (startField(corner) + steps) % RING
export const onRing = (steps: number): boolean => steps >= 0 && steps < RING
export const isHome = (steps: number): boolean => steps >= GOAL

export interface SheepSeat {
  corner: number
  /** The steps of every sheep: PEN, 0.. on the way, RING.. on the own way, GOAL = in the fold. */
  sheep: number[]
  blessings: number
  /** Turns in a row without any move (two give a blessing as comfort). */
  stuck: number
}

export type SheepPhase = 'roll' | 'move' | 'meet' | 'over'

export interface SheepState {
  seats: SheepSeat[]
  turn: number
  die: number
  phase: SheepPhase
  /** How many sixes in a row this turn already gave another roll. */
  extra: number
  /** The sheep that has just landed on others (phase `meet`). */
  meet: { sheep: number; field: number } | null
  winner: number | null
}

export type SheepEvent = 'out' | 'staff' | 'dove' | 'spring' | 'home' | 'sent' | 'spared' | 'comfort' | 'again' | 'win' | 'stuck'
export interface SheepStep {
  state: SheepState
  events: SheepEvent[]
}

export function newSheepGame(players: number, perSeat: number): SheepState {
  const n = Math.min(SHEEP_PLAYERS_MAX, Math.max(SHEEP_PLAYERS_MIN, players))
  return {
    seats: Array.from({ length: n }, (_, i) => ({
      corner: cornerOf(i, n),
      sheep: Array.from({ length: perSeat }, (_, k) => (k === 0 ? 0 : PEN)),
      blessings: 0,
      stuck: 0
    })),
    turn: 0,
    die: 0,
    phase: 'roll',
    extra: 0,
    meet: null,
    winner: null
  }
}

export const rollDie6 = (rand: () => number = Math.random): number => Math.min(6, 1 + Math.floor(rand() * 6))

const clone = (s: SheepState): SheepState => ({ ...s, meet: s.meet ? { ...s.meet } : null, seats: s.seats.map((x) => ({ ...x, sheep: [...x.sheep] })) })

/** Where a sheep would end with this number (the staff not yet counted), or null when it cannot move. */
export function target(steps: number, die: number): number | null {
  if (isHome(steps)) return null
  if (steps === PEN) return die >= 5 ? 0 : null
  return Math.min(GOAL, steps + die)
}

/** The sheep of the one on turn that can move with the number that lies (of two on the same spot only one). */
export function movable(s: SheepState): number[] {
  const seat = s.seats[s.turn]!
  const out: number[] = []
  const seen = new Set<number>()
  seat.sheep.forEach((steps, i) => {
    if (target(steps, s.die) === null || seen.has(steps)) return
    seen.add(steps)
    out.push(i)
  })
  return out
}

/** The rival sheep that stand on this field of the way: [seat, sheep]. */
export function rivalsOn(s: SheepState, field: number, mine: number): [number, number][] {
  const out: [number, number][] = []
  s.seats.forEach((seat, j) => {
    if (j === mine) return
    seat.sheep.forEach((steps, k) => {
      if (onRing(steps) && fieldOf(seat.corner, steps) === field) out.push([j, k])
    })
  })
  return out
}

/** On these fields nobody is sent home: the spring, and every start field. */
export const isSafe = (field: number): boolean => kindOf(field) === 'spring' || kindOf(field) === 'start'

/** The number lies. `stuck`: nothing can move with it. */
export function afterRoll(s: SheepState, die: number): SheepStep {
  const next = clone(s)
  next.die = die
  next.phase = 'move'
  return { state: next, events: movable(next).length ? [] : ['stuck'] }
}

/** Nothing can move: the turn passes; the second time in a row there is a blessing as comfort. */
export function pass(s: SheepState): SheepStep {
  const next = clone(s)
  const seat = next.seats[next.turn]!
  const events: SheepEvent[] = []
  seat.stuck++
  if (seat.stuck >= 2) {
    seat.stuck = 0
    if (seat.blessings < BLESSINGS_MAX) {
      seat.blessings++
      events.push('comfort')
    }
  }
  return finishTurn(next, events)
}

/** A blessing: the number is thrown away and the die is rolled again. */
export function useBlessing(s: SheepState): SheepState {
  const seat = s.seats[s.turn]!
  if (s.phase !== 'move' || seat.blessings <= 0) return s
  const next = clone(s)
  next.seats[next.turn]!.blessings--
  next.phase = 'roll'
  next.die = 0
  return next
}

/** The sheep `i` of the one on turn walks. */
export function move(s: SheepState, i: number): SheepStep {
  if (s.phase !== 'move') return { state: s, events: [] }
  const steps = s.seats[s.turn]!.sheep[i]
  // (a sheep on the same spot as a movable one may be tapped too)
  const pick = movable(s).find((k) => s.seats[s.turn]!.sheep[k] === steps)
  if (pick === undefined) return { state: s, events: [] }
  const next = clone(s)
  const seat = next.seats[next.turn]!
  const events: SheepEvent[] = []
  const from = seat.sheep[pick]!
  let to = target(from, next.die)!
  seat.stuck = 0
  if (from === PEN) events.push('out')
  if (onRing(to) && from !== PEN) {
    const kind = kindOf(fieldOf(seat.corner, to))
    if (kind === 'staff') {
      to = Math.min(GOAL, to + STAFF_STEPS)
      events.push('staff')
    } else if (kind === 'dove') {
      if (seat.blessings < BLESSINGS_MAX) {
        seat.blessings++
        events.push('dove')
      }
    } else if (kind === 'spring') events.push('spring')
  }
  seat.sheep[pick] = to
  if (isHome(to)) {
    events.push('home')
    if (seat.sheep.every(isHome)) {
      next.phase = 'over'
      next.winner = next.turn
      events.push('win')
      return { state: next, events }
    }
  }
  if (onRing(to)) {
    const field = fieldOf(seat.corner, to)
    if (!isSafe(field) && rivalsOn(next, field, next.turn).length) {
      next.phase = 'meet'
      next.meet = { sheep: pick, field }
      return { state: next, events }
    }
  }
  return finishTurn(next, events)
}

/** On another sheep: send it home to its pasture, or spare it and receive a blessing. */
export function decide(s: SheepState, choice: 'send' | 'spare'): SheepStep {
  if (s.phase !== 'meet' || !s.meet) return { state: s, events: [] }
  const next = clone(s)
  const events: SheepEvent[] = []
  if (choice === 'send') {
    for (const [j, k] of rivalsOn(next, next.meet!.field, next.turn)) next.seats[j]!.sheep[k] = PEN
    events.push('sent')
  } else {
    const seat = next.seats[next.turn]!
    seat.blessings = Math.min(BLESSINGS_MAX, seat.blessings + 1)
    events.push('spared')
  }
  next.meet = null
  return finishTurn(next, events)
}

/** After a move: a 6 gives another roll, else the next one is on turn. */
function finishTurn(s: SheepState, events: SheepEvent[]): SheepStep {
  if (s.die === 6 && s.extra < EXTRA_ROLLS_MAX) {
    s.extra++
    events.push('again')
  } else {
    s.extra = 0
    s.turn = (s.turn + 1) % s.seats.length
  }
  s.die = 0
  s.phase = 'roll'
  return { state: s, events }
}

/** How far a seat is: the steps of all its sheep together (for the ranking and for Lamby). */
export const progressOf = (seat: SheepSeat): number => seat.sheep.reduce((sum, x) => sum + (x === PEN ? 0 : x + 1), 0)
export const homeCount = (seat: SheepSeat): number => seat.sheep.filter(isHome).length

/**
 * Which sheep Lamby moves (skill 0 to 1): the easy one often just takes any, the better one brings sheep home, gets them out, uses the special
 * fields and walks the one in front.
 */
export function botMove(s: SheepState, skill: number, rand: () => number = Math.random): number {
  const options = movable(s)
  if (options.length <= 1) return options[0] ?? -1
  if (rand() > 0.25 + skill * 0.75) return options[Math.min(options.length - 1, Math.floor(rand() * options.length))]!
  const seat = s.seats[s.turn]!
  const worth = (i: number): number => {
    const from = seat.sheep[i]!
    const to = target(from, s.die)!
    if (isHome(to)) return 1000
    if (from === PEN) return 600
    let w = to
    if (onRing(to)) {
      const field = fieldOf(seat.corner, to)
      const kind = kindOf(field)
      if (kind === 'staff') w += 120
      else if (kind === 'dove') w += 90
      else if (kind === 'spring') w += 60
      if (!isSafe(field) && rivalsOn(s, field, s.turn).length) w += 80
    } else w += 200
    return w
  }
  return options.reduce((best, i) => (worth(i) > worth(best) ? i : best), options[0]!)
}

/** What Lamby does on another sheep: she is gentle. Only when she is behind she sometimes sends home (more often the stronger she is). */
export function botDecide(s: SheepState, skill: number, rand: () => number = Math.random): 'send' | 'spare' {
  const mine = progressOf(s.seats[s.turn]!)
  const best = Math.max(...s.seats.filter((_, i) => i !== s.turn).map(progressOf))
  return mine < best && rand() < skill * 0.7 ? 'send' : 'spare'
}

// ── where things are on the board (percent of its width and height) ──
export interface Spot {
  x: number
  y: number
}
// the way is a rectangle (Anton 11.12.2026: round or with corners, not an oval). `across` = steps along the top edge; the side edges have
// `16 - across`. On a tall phone few across, on a wide screen many.
export const WAY = { left: 9, right: 91, top: 7, bottom: 93 }
export const TALL = 6
export type Across = 4 | 6 | 10 | 12
/** The steps across that make the fields about evenly spaced on a board of this shape (width / height). */
export const acrossFor = (aspect: number): Across => (aspect < 0.5 ? 4 : aspect < 1 ? 6 : aspect < 2.4 ? 10 : 12)

const upOf = (across: number): number => RING / 2 - across
export function ringSpot(field: number, across: number = TALL): Spot {
  const up = upOf(across)
  const { left, right, top, bottom } = WAY
  // (turned so that the four start fields lie mirrored near the four corners)
  const p = (((field + (up - 8) / 2) % RING) + RING) % RING
  if (p <= up) return { x: left, y: bottom - (p * (bottom - top)) / up }
  if (p <= up + across) return { x: left + ((p - up) * (right - left)) / across, y: top }
  if (p <= 2 * up + across) return { x: right, y: top + ((p - up - across) * (bottom - top)) / up }
  return { x: right - ((p - 2 * up - across) * (right - left)) / across, y: bottom }
}
/** Corners: 0 lower left, 1 upper left, 2 upper right, 3 lower right. */
const isLeft = (corner: number): boolean => corner < 2
const isTop = (corner: number): boolean => corner === 1 || corner === 2
const isTall = (across: number): boolean => across < RING / 4

/** The own way inward: from one's start field straight towards the middle. */
export function homeSpot(corner: number, i: number, across: number = TALL): Spot {
  const start = ringSpot(startField(corner), across)
  if (isTall(across)) return { x: start.x + (isLeft(corner) ? 1 : -1) * (i + 1) * 12.5, y: start.y }
  return { x: start.x, y: start.y + (isTop(corner) ? 1 : -1) * (i + 1) * 15 }
}
export const FOLD: Spot = { x: 50, y: 50 }
/** The pasture lies inside the way, between one's own way and the fold. */
export function penSpot(corner: number, across: number = TALL): Spot {
  const start = ringSpot(startField(corner), across)
  if (isTall(across)) {
    const step = (WAY.bottom - WAY.top) / upOf(across)
    return { x: isLeft(corner) ? 27 : 73, y: start.y + (isTop(corner) ? 1 : -1) * 2.1 * step }
  }
  const step = (WAY.right - WAY.left) / across
  return { x: start.x + (isLeft(corner) ? 1 : -1) * 2.1 * step, y: isTop(corner) ? 31 : 69 }
}

/** Where sheep `i` of this seat is drawn (several on the same spot stand a little apart). */
export function sheepSpot(s: SheepState, seatIndex: number, i: number, across: number = TALL): Spot {
  const seat = s.seats[seatIndex]!
  const steps = seat.sheep[i]!
  if (steps === PEN) {
    const c = penSpot(seat.corner, across)
    const k = seat.sheep.slice(0, i).filter((x) => x === PEN).length
    return { x: c.x + (k % 2 ? 4.2 : -4.2), y: c.y + (k > 1 ? 3 : -3) }
  }
  let base: Spot
  if (isHome(steps)) base = { x: FOLD.x + (isLeft(seat.corner) ? -6 : 6), y: FOLD.y + (isTop(seat.corner) ? -4 : 4) }
  else if (steps >= RING) base = homeSpot(seat.corner, steps - RING, across)
  else base = ringSpot(fieldOf(seat.corner, steps), across)
  // who else stands here: spread on a small ring
  const here: string[] = []
  s.seats.forEach((other, j) =>
    other.sheep.forEach((x, k) => {
      if (x === PEN) return
      const same = onRing(steps) ? onRing(x) && fieldOf(other.corner, x) === fieldOf(seat.corner, steps) : j === seatIndex && (isHome(steps) ? isHome(x) : x === steps)
      if (same) here.push(`${j}:${k}`)
    })
  )
  if (here.length <= 1) return base
  const a = (here.indexOf(`${seatIndex}:${i}`) * 2 * Math.PI) / here.length - Math.PI / 2
  return { x: base.x + Math.cos(a) * 3.2, y: base.y + Math.sin(a) * 3.2 }
}

/** A kept round that is still whole. */
export function readSheepState(v: unknown): SheepState | null {
  const s = v as SheepState | null
  if (!s || !Array.isArray(s.seats) || s.seats.length < SHEEP_PLAYERS_MIN || s.seats.length > SHEEP_PLAYERS_MAX) return null
  if (!['roll', 'move', 'meet'].includes(s.phase) || !Number.isInteger(s.turn) || s.turn < 0 || s.turn >= s.seats.length) return null
  if (s.seats.some((x) => !x || !Array.isArray(x.sheep) || !x.sheep.length || x.sheep.some((n) => !Number.isInteger(n) || n < PEN || n > GOAL))) return null
  if (s.phase === 'meet' && !s.meet) return null
  return clone(s)
}
