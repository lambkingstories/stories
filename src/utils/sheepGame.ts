/**
 * "Schafe im Stall" (Anton 10.12.2026; renamed 12.12.2026): the shepherds bring their sheep home. The pure rules, so they can be tested; the screen is
 * `views/app/AppFamilySheepView.vue`. An own game with an own board and own rules (the way goes round as a rectangle, not as a cross).
 *
 * A way of 32 fields goes round the meadow, with round corners. In its middle lie four stone pens, one for every shepherd. Every shepherd has
 * a corner: there the sheep wait outside the way, there is the start field, and from there two fields of their own lead into their pen (the
 * "fold" of the rules). One sheep stands on the start field from the beginning; the others come out with a 5 or a 6. A 6 gives another
 * roll (twice at most). On another sheep one may send it back to wait, or spare it and get a blessing; a blessing lets one roll a second time and
 * take the better of the two numbers (Anton 12.12.2026: a plain re-roll could give less).
 * Special fields: the spring (nobody is sent away there), the shepherd's staff (three fields further), the dove (a blessing). No exact number
 * is needed to get into the fold. Whoever has all sheep in the fold first has won.
 *
 * One round: a sheep walks the whole way and arrives at its own start field again (the "gate", step `RING`), and only then turns into its own way
 * (Anton 12.12.2026: after one round the sheep go into the stall).
 */
export const RING = 32
/** The two fields of one's own way inward. */
export const HOME_PATH = 2
/** From this many steps on a sheep is in the fold: round (the gate on the start field), the own way, the fold. */
export const GOAL = RING + 1 + HOME_PATH
/** The version of a kept round (older ones counted the way inward differently). */
export const SHEEP_VERSION = 2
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
  /** After a blessing: the number of the first roll (the second one lies in `die`); one may take either. 0 = no blessing used. */
  alt: number
  /** For kept rounds: which counting of the way it was made with. */
  ver?: number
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
    alt: 0,
    ver: SHEEP_VERSION,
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
export function movable(s: SheepState, die: number = s.die): number[] {
  const seat = s.seats[s.turn]!
  const out: number[] = []
  const seen = new Set<number>()
  seat.sheep.forEach((steps, i) => {
    if (target(steps, die) === null || seen.has(steps)) return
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
  // (with a blessing there are two numbers: the one that moves a sheep, or the bigger one, is taken first; stuck only when neither moves)
  if (next.alt > 0) {
    const mine = movable(next).length > 0
    const other = movable(next, next.alt).length > 0
    if ((!mine && other) || (mine && other && next.alt > next.die)) [next.die, next.alt] = [next.alt, next.die]
  }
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

/** A blessing: the die is rolled a second time; the first number is kept in `alt` and one takes the better one (or the other, if one likes). */
export function useBlessing(s: SheepState): SheepState {
  const seat = s.seats[s.turn]!
  if (s.phase !== 'move' || seat.blessings <= 0 || s.alt > 0) return s
  const next = clone(s)
  next.seats[next.turn]!.blessings--
  next.alt = s.die
  next.phase = 'roll'
  next.die = 0
  return next
}

/** After a blessing: take the other of the two numbers. */
export function swapDie(s: SheepState): SheepState {
  if (s.phase !== 'move' || s.alt <= 0) return s
  return { ...clone(s), die: s.alt, alt: s.die }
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
  s.alt = 0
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

/** Lamby uses a blessing when her number is small (the more often the better she plays). */
export function botBlessing(s: SheepState, skill: number, rand: () => number = Math.random): boolean {
  const seat = s.seats[s.turn]!
  return s.phase === 'move' && s.alt === 0 && seat.blessings > 0 && s.die <= 3 && rand() < 0.3 + skill * 0.6
}

/** After a blessing she takes the bigger number. */
export const botSwap = (s: SheepState): boolean => s.alt > s.die && movable(s, s.alt).length > 0

/** What Lamby does on another sheep: she is gentle. Only when she is behind she sometimes sends home (more often the stronger she is). */
export function botDecide(s: SheepState, skill: number, rand: () => number = Math.random): 'send' | 'spare' {
  const mine = progressOf(s.seats[s.turn]!)
  const best = Math.max(...s.seats.filter((_, i) => i !== s.turn).map(progressOf))
  return mine < best && rand() < skill * 0.7 ? 'send' : 'spare'
}

// ── where things are on the board (percent of its width and height; `aspect` = width / height of the board) ──
export interface Spot {
  x: number
  y: number
}
/** A tall phone, if nothing else is known. */
export const TALL = 0.62
/**
 * The way: a rectangle with round corners (Anton 11.12.2026). The waiting sheep stand outside it, at the ends of the long direction: above and
 * below on a tall screen, left and right on a wide one. All in percent.
 */
export function wayBox(aspect: number = TALL): { left: number; right: number; top: number; bottom: number } {
  return aspect < 1 ? { left: 9, right: 91, top: 13, bottom: 87 } : { left: 14, right: 86, top: 9, bottom: 91 }
}
/** Corners: 0 lower left, 1 upper left, 2 upper right, 3 lower right. */
const isLeft = (corner: number): boolean => corner < 2
const isTop = (corner: number): boolean => corner === 1 || corner === 2

/**
 * A field of the way. Eight fields from corner to corner, so every start field lies exactly in the round of a corner; the way goes from the
 * lower left corner up, to the right, down and back.
 */
export function ringSpot(field: number, aspect: number = TALL): Spot {
  const box = wayBox(aspect)
  // measured in "width units" (100 = the width of the board), so that the round of a corner is a real circle
  const tall = 100 / aspect
  const x0 = box.left
  const x1 = box.right
  const y0 = (box.top / 100) * tall
  const y1 = (box.bottom / 100) * tall
  const r = Math.min(x1 - x0, y1 - y0) * 0.2
  const quarter = (Math.PI / 2) * r
  const side = Math.floor((((field % RING) + RING) % RING) / 8)
  const step = (((field % RING) + RING) % RING) % 8
  const straight = side % 2 === 0 ? y1 - y0 - 2 * r : x1 - x0 - 2 * r
  // from the middle of one corner's round: half a round, the straight edge, half the next round
  const d = (step / 8) * (quarter + straight)
  const corner = [
    { cx: x0 + r, cy: y1 - r },
    { cx: x0 + r, cy: y0 + r },
    { cx: x1 - r, cy: y0 + r },
    { cx: x1 - r, cy: y1 - r }
  ]
  // the angle at the middle of each corner's round (screen angles: y goes down)
  const mid = [135, 225, 315, 45].map((a) => (a * Math.PI) / 180)
  let x: number
  let y: number
  if (d <= quarter / 2) {
    const a = mid[side]! + d / r
    x = corner[side]!.cx + r * Math.cos(a)
    y = corner[side]!.cy + r * Math.sin(a)
  } else if (d <= quarter / 2 + straight) {
    const e = d - quarter / 2
    if (side === 0) [x, y] = [x0, y1 - r - e]
    else if (side === 1) [x, y] = [x0 + r + e, y0]
    else if (side === 2) [x, y] = [x1, y0 + r + e]
    else [x, y] = [x1 - r - e, y1]
  } else {
    const next = (side + 1) % 4
    const a = mid[next]! - (quarter + straight - d) / r
    x = corner[next]!.cx + r * Math.cos(a)
    y = corner[next]!.cy + r * Math.sin(a)
  }
  return { x, y: (y / tall) * 100 }
}

/** The four stone pens in the middle, two by two, each towards its corner. */
export function penSpot(corner: number, aspect: number = TALL): Spot {
  const dx = aspect < 1 ? 15.5 : 15.5 / aspect
  const dy = aspect < 1 ? 17 * aspect : 17
  return { x: 50 + (isLeft(corner) ? -dx : dx), y: 50 + (isTop(corner) ? -dy : dy) }
}
/** Where the sheep of a corner wait before they come out: outside the way. */
export function waitSpot(corner: number, aspect: number = TALL): Spot {
  if (aspect < 1) return { x: isLeft(corner) ? 21 : 79, y: isTop(corner) ? 5 : 95 }
  return { x: isLeft(corner) ? 6 : 94, y: isTop(corner) ? 25 : 75 }
}
/** The own way inward: two fields evenly between one's corner and the entrance of one's pen. */
export function homeSpot(corner: number, i: number, aspect: number = TALL): Spot {
  const from = ringSpot(startField(corner), aspect)
  const to = penSpot(corner, aspect)
  // (in "width units": how far from the corner field to the middle of the pen, and to its wall)
  const length = Math.hypot(to.x - from.x, (to.y - from.y) / aspect)
  const free = length - (aspect < 1 ? 13.5 : 13.5 / aspect)
  // (never so close that two fields touch)
  const k = Math.max(((i + 1) * free) / 3, (i + 1) * (aspect < 1 ? 8.2 : 8.2 / aspect)) / length
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
}

/** Where sheep `i` of this seat is drawn (several on the same spot stand a little apart). */
export function sheepSpot(s: SheepState, seatIndex: number, i: number, aspect: number = TALL): Spot {
  const seat = s.seats[seatIndex]!
  const steps = seat.sheep[i]!
  // waiting outside the way, and at home in the pen: side by side, two in a row
  if (steps === PEN) {
    const c = waitSpot(seat.corner, aspect)
    const waiting = seat.sheep.slice(0, i).filter((x) => x === PEN).length
    const off = waiting - (seat.sheep.filter((x) => x === PEN).length - 1) / 2
    return aspect < 1 ? { x: c.x + off * 9, y: c.y } : { x: c.x, y: c.y + off * 13 }
  }
  if (isHome(steps)) {
    const c = penSpot(seat.corner, aspect)
    const k = seat.sheep.slice(0, i).filter(isHome).length
    const n = seat.sheep.filter(isHome).length
    // one sheep in the middle, two side by side, more of them two in a row
    const row = n > 2 ? (k > 1 ? 1 : -1) : 0
    const alone = n === 1 || (n === 3 && k === 2)
    return { x: c.x + (alone ? 0 : k % 2 ? 5 : -5), y: c.y + row * (aspect < 1 ? 3 : 6) }
  }
  // (the gate, step RING, is the start field again; then the own way)
  const base = steps > RING ? homeSpot(seat.corner, steps - RING - 1, aspect) : ringSpot(fieldOf(seat.corner, steps), aspect)
  // who else stands here: spread on a small ring
  const here: string[] = []
  s.seats.forEach((other, j) =>
    other.sheep.forEach((x, k) => {
      if (x === PEN || isHome(x)) return
      const same = steps <= RING ? x <= RING && fieldOf(other.corner, x) === fieldOf(seat.corner, steps) : j === seatIndex && x === steps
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
  // (a round kept with the old counting of the way is not taken up again)
  if (s.ver !== SHEEP_VERSION) return null
  return clone({ ...s, alt: Number.isInteger(s.alt) && s.alt > 0 && s.alt <= 6 ? s.alt : 0 })
}
