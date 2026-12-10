/**
 * "Die Kundschafter" (Anton 10.12.2026): scouts walk through the promised land (Numbers 13) and keep in mind what lies under which basket. The
 * pure rules, so they can be tested; the screen is `views/app/AppFamilyScoutsView.vue`. An own game with an own map and own rules.
 *
 * Twelve baskets stand on the paths of the land, under each lies one finding (mixed for every game). A scroll shows what Moses wants to know
 * next, the same for everybody. One die; one walks up to that many steps. On a basket one may look under it. Whoever knows where the thing
 * lies walks back to the camp and points at the basket: right, and the scroll is theirs; wrong, and one has to go out into the land again.
 * With a 6 one may follow the pillar of cloud to any basket instead. Twice in a game a scout may take courage and roll again.
 */
export const FINDINGS = ['grapes', 'pomegranate', 'figs', 'honey', 'milk', 'olives', 'wheat', 'bread', 'well', 'brook', 'city', 'sandal'] as const
export type Finding = (typeof FINDINGS)[number]
export const SCOUT_GOALS = [3, 5] as const
export const SCOUT_PLAYERS_MIN = 2
export const SCOUT_PLAYERS_MAX = 4
export const COURAGE = 2

// ── the map: 25 places in five rows and the camp below (percent of width and height of the upright map) ──
export const CAMP = 25
const COLS = [13, 31.5, 50, 68.5, 87]
const ROWS = [70, 56.5, 43, 29.5, 16]
/** A little unevenness, so that the paths do not look like a chess board. */
const JITTER: [number, number][] = [
  [0, 1.5], [1.5, -1], [-1, 1.5], [1, -0.5], [-0.5, 1],
  [1.5, 0], [-1.5, 1.5], [1, -1], [-1, 1.5], [0.5, -1],
  [-0.5, -1], [1, 1.5], [-1.5, 0], [1.5, -1.5], [0, 1],
  [1, 1], [-1, -1], [1.5, 1], [-0.5, -1], [-1.5, 1.5],
  [0.5, -0.5], [-1, 1], [0, -0.5], [1, 1], [-0.5, 0]
]
export interface Place {
  x: number
  y: number
}
export const PLACES: Place[] = [
  ...ROWS.flatMap((y, r) => COLS.map((x, c) => ({ x: x + JITTER[r * 5 + c]![0], y: y + JITTER[r * 5 + c]![1] }))),
  { x: 50, y: 85 }
]
/** The places that carry a basket (never two next to each other). */
export const BASKETS: number[] = [0, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]
/** A few links of the grid are left out, so that there are real ways to think about. */
const GAPS = new Set(['1-6', '3-8', '11-12', '12-13', '16-21', '18-23'])
export const EDGES: [number, number][] = (() => {
  const out: [number, number][] = []
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const i = r * 5 + c
      if (c < 4 && !GAPS.has(`${i}-${i + 1}`)) out.push([i, i + 1])
      if (r < 4 && !GAPS.has(`${i}-${i + 5}`)) out.push([i, i + 5])
    }
  }
  out.push([CAMP, 1], [CAMP, 2], [CAMP, 3])
  return out
})()
const NEXT: number[][] = PLACES.map((_, i) => EDGES.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])))

/** The number of steps from a place to every other one. */
export function distances(from: number): number[] {
  const d = PLACES.map(() => Infinity)
  d[from] = 0
  const queue = [from]
  while (queue.length) {
    const at = queue.shift()!
    for (const n of NEXT[at]!) {
      if (d[n]! <= d[at]! + 1) continue
      d[n] = d[at]! + 1
      queue.push(n)
    }
  }
  return d
}

/** The places one can reach with this number (at least one step). */
export const reachable = (from: number, die: number): number[] => distances(from).flatMap((d, i) => (d >= 1 && d <= die ? [i] : []))

export interface Scout {
  at: number
  found: Finding[]
  courage: number
  /** False after a wrong report, until the scout has looked under a basket again. */
  mayReport: boolean
}

export type ScoutPhase = 'roll' | 'move' | 'peek' | 'report' | 'over'

export interface ScoutState {
  seats: Scout[]
  turn: number
  die: number
  phase: ScoutPhase
  /** What lies under the basket at `BASKETS[i]`. */
  under: Finding[]
  /** The findings Moses will still ask for; the first one is the scroll of now. */
  quests: Finding[]
  goal: number
  winner: number | null
}

const shuffled = <T>(list: readonly T[], rand: () => number): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export function newScoutGame(players: number, goal: number, rand: () => number = Math.random): ScoutState {
  const n = Math.min(SCOUT_PLAYERS_MAX, Math.max(SCOUT_PLAYERS_MIN, players))
  return {
    seats: Array.from({ length: n }, () => ({ at: CAMP, found: [], courage: COURAGE, mayReport: true })),
    turn: 0,
    die: 0,
    phase: 'roll',
    under: shuffled(FINDINGS, rand),
    quests: shuffled(FINDINGS, rand),
    goal,
    winner: null
  }
}

export const quest = (s: ScoutState): Finding => s.quests[0]!
/** The basket (index into BASKETS) at a place, or -1. */
export const basketAt = (place: number): number => BASKETS.indexOf(place)

const clone = (s: ScoutState): ScoutState => ({ ...s, seats: s.seats.map((x) => ({ ...x, found: [...x.found] })), under: [...s.under], quests: [...s.quests] })

export function rolled(s: ScoutState, die: number): ScoutState {
  return { ...clone(s), die, phase: 'move' }
}

/** Take courage: the number is thrown away and the die is rolled again. */
export function takeCourage(s: ScoutState): ScoutState {
  if (s.phase !== 'move' || s.seats[s.turn]!.courage <= 0) return s
  const next = clone(s)
  next.seats[next.turn]!.courage--
  next.die = 0
  next.phase = 'roll'
  return next
}

/** The places that can be tapped now: within reach, or (with a 6) any basket by the pillar of cloud. */
export function choices(s: ScoutState): { walk: number[]; cloud: number[] } {
  if (s.phase !== 'move') return { walk: [], cloud: [] }
  const at = s.seats[s.turn]!.at
  const walk = reachable(at, s.die)
  const cloud = s.die === 6 ? BASKETS.filter((b) => b !== at && !walk.includes(b)) : []
  return { walk, cloud }
}

export function endTurn(s: ScoutState): ScoutState {
  const next = clone(s)
  next.turn = (next.turn + 1) % next.seats.length
  next.die = 0
  next.phase = 'roll'
  return next
}

/** The scout on turn goes to a place. A basket: look under it. The camp: report (when allowed). Else the turn passes. */
export function goTo(s: ScoutState, place: number): ScoutState {
  const c = choices(s)
  if (!c.walk.includes(place) && !c.cloud.includes(place)) return s
  const next = clone(s)
  const me = next.seats[next.turn]!
  me.at = place
  if (basketAt(place) >= 0) {
    me.mayReport = true
    next.phase = 'peek'
    return next
  }
  if (place === CAMP && me.mayReport) {
    next.phase = 'report'
    return next
  }
  return endTurn(next)
}

/** At the camp: "it lies under this basket". `null` = say nothing and wait. */
export function report(s: ScoutState, basket: number | null): { state: ScoutState; right: boolean | null } {
  if (s.phase !== 'report') return { state: s, right: null }
  if (basket === null) return { state: endTurn(s), right: null }
  const next = clone(s)
  const me = next.seats[next.turn]!
  const right = next.under[basket] === quest(next)
  if (right) {
    me.found.push(quest(next))
    next.quests = next.quests.slice(1)
    if (me.found.length >= next.goal || !next.quests.length) {
      next.phase = 'over'
      next.winner = next.turn
      return { state: next, right }
    }
  } else me.mayReport = false
  return { state: endTurn(next), right }
}

// ── Lamby ──
/** What Lamby has kept in mind: basket index -> finding. She only knows what was shown to her. */
export type ScoutMind = Record<number, Finding>

/** She has seen under a basket: she keeps it in mind, or not (by her level). */
export function botSee(mind: ScoutMind, basket: number, finding: Finding, skill: number, rand: () => number = Math.random): ScoutMind {
  return rand() < 0.4 + skill * 0.6 ? { ...mind, [basket]: finding } : mind
}

export const botKnows = (s: ScoutState, mind: ScoutMind): number | null => {
  const hit = Object.entries(mind).find(([, f]) => f === quest(s))
  return hit ? Number(hit[0]) : null
}

/** Where Lamby goes: home to the camp when she knows the answer, else to a basket she does not know yet. */
export function botGo(s: ScoutState, mind: ScoutMind, skill: number, rand: () => number = Math.random): number {
  const c = choices(s)
  const all = [...c.walk, ...c.cloud]
  if (!all.length) return -1
  const me = s.seats[s.turn]!
  const pick = (list: number[]) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))]!
  // the easy one sometimes just strolls
  if (rand() > 0.45 + skill * 0.55) return pick(all)
  if (botKnows(s, mind) !== null && me.mayReport) {
    if (all.includes(CAMP)) return CAMP
    const toCamp = distances(CAMP)
    return all.reduce((best, p) => (toCamp[p]! < toCamp[best]! ? p : best), all[0]!)
  }
  const unknown = all.filter((p) => basketAt(p) >= 0 && mind[basketAt(p)] === undefined)
  if (unknown.length) return pick(unknown)
  // nothing new in reach: towards the nearest basket she does not know
  const open = BASKETS.filter((b, i) => mind[i] === undefined && b !== me.at)
  if (open.length) {
    const fromMe = distances(me.at)
    const aim = open.reduce((best, b) => (fromMe[b]! < fromMe[best]! ? b : best), open[0]!)
    const toAim = distances(aim)
    return all.reduce((best, p) => (toAim[p]! < toAim[best]! ? p : best), all[0]!)
  }
  return pick(all)
}

/** A kept round that is still whole. */
export function readScoutState(v: unknown): ScoutState | null {
  const s = v as ScoutState | null
  if (!s || !Array.isArray(s.seats) || s.seats.length < SCOUT_PLAYERS_MIN || s.seats.length > SCOUT_PLAYERS_MAX) return null
  if (!['roll', 'move', 'peek', 'report'].includes(s.phase) || !Number.isInteger(s.turn) || s.turn < 0 || s.turn >= s.seats.length) return null
  if (!Array.isArray(s.under) || s.under.length !== BASKETS.length || !Array.isArray(s.quests) || !s.quests.length) return null
  if (s.seats.some((x) => !x || !Number.isInteger(x.at) || x.at < 0 || x.at >= PLACES.length || !Array.isArray(x.found))) return null
  return clone(s)
}
