/**
 * "Die Kundschafter" (Anton 10.12.2026): scouts walk through the promised land (Numbers 13) and keep in mind what lies under which tree. The
 * pure rules, so they can be tested; the screen is `views/app/AppFamilyScoutsView.vue`. An own game with an own map and own rules.
 *
 * Winding ways lead through the woods of the land. Beside them are twelve hiding places (trees, rocks, a cave, a village ...; in the code a
 * "tree"), in each lies one finding (mixed for every game). A scroll shows what Moses wants to know
 * next, the same for everybody. One die; one walks up to that many steps. On the field of a tree one may look under it. Whoever knows where the thing
 * lies walks back to the camp and points at the tree: right, and the scroll is theirs; wrong, and one has to go out into the land again.
 * With a 6 one may follow the pillar of cloud to any tree instead. Twice in a game a scout may take courage and roll again.
 */
export const FINDINGS = ['grapes', 'pomegranate', 'figs', 'honey', 'milk', 'olives', 'wheat', 'bread', 'well', 'brook', 'city', 'sandal'] as const
export type Finding = (typeof FINDINGS)[number]
export const SCOUT_GOALS = [3, 5] as const
export const SCOUT_PLAYERS_MIN = 2
export const SCOUT_PLAYERS_MAX = 4
export const COURAGE = 2

// ── the map: the camp below, a great round way with short cuts through the middle (percent of width and height of the upright map) ──
export const CAMP = 0
export interface Place {
  x: number
  y: number
}
const AT: [number, number][] = [
  [50, 89], [35, 83], [21, 78], [12, 69], [21, 62], [34, 58], [23, 51], [11, 45], [13, 35], [25, 29], [13, 22], [22, 13],
  [35, 11], [47, 17], [59, 11], [72, 14], [83, 10], [89, 19], [78, 25], [88, 35], [86, 45], [74, 50], [87, 58], [85, 68], [76, 76], [64, 83],
  [50, 78], [46, 69], [58, 63], [47, 55], [50, 45], [37, 41], [63, 40], [66, 31], [52, 29]
]
export const PLACES: Place[] = AT.map(([x, y]) => ({ x, y }))
/** The fields beside which a tree stands (never two next to each other). */
export const TREES: number[] = [3, 5, 7, 10, 12, 15, 19, 21, 23, 27, 30, 33]
/** On which side of its field every tree stands. */
export const TREE_SIDE: [number, number][] = [
  [0, -9.5], [2.5, -7.3], [10.5, -4.8], [-2.8, -8.2], [-2.5, 7.3], [8, 4], [-10.8, 0], [-12, 0], [-8.2, -3.8], [-9.5, 0], [-6.3, -8.5], [-2.5, -7.3]
]
/** What stands at each hiding place (not only trees, Anton 11.12.2026): its picture is `baum-<x>.webp` or `ort-<x>.webp`, its name `p_<x>`. */
export const LANDMARKS = ['oel', 'felsen', 'palme', 'hoehle', 'granat', 'wald', 'feige', 'dorf', 'turm', 'steine', 'huette', 'weinberg'] as const
export type Landmark = (typeof LANDMARKS)[number]
export const TREE_PICTURES: Landmark[] = ['oel', 'palme', 'granat', 'feige']
export const landmarkFile = (tree: number): string => {
  const kind = LANDMARKS[tree]!
  return `${TREE_PICTURES.includes(kind) ? 'baum' : 'ort'}-${kind}.webp`
}
export const EDGES: [number, number][] = [
  // the great way round
  ...Array.from({ length: 25 }, (_, i): [number, number] => [i, i + 1]),
  [25, CAMP],
  // through the middle
  [CAMP, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 9], [31, 6], [30, 32], [32, 21], [32, 33], [33, 18], [33, 34], [34, 13], [30, 34]
]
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
  /** False after a wrong report, until the scout has looked under a tree again. */
  mayReport: boolean
}

export type ScoutPhase = 'roll' | 'move' | 'peek' | 'report' | 'over'

export interface ScoutState {
  seats: Scout[]
  turn: number
  die: number
  phase: ScoutPhase
  /** What lies under the tree at `TREES[i]`. */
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
/** The tree (index into TREES) at a field, or -1. */
export const treeAt = (place: number): number => TREES.indexOf(place)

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

/** The fields that can be tapped now: within reach, or (with a 6) any tree by the pillar of cloud. */
export function choices(s: ScoutState): { walk: number[]; cloud: number[] } {
  if (s.phase !== 'move') return { walk: [], cloud: [] }
  const at = s.seats[s.turn]!.at
  const walk = reachable(at, s.die)
  const cloud = s.die === 6 ? TREES.filter((b) => b !== at && !walk.includes(b)) : []
  return { walk, cloud }
}

export function endTurn(s: ScoutState): ScoutState {
  const next = clone(s)
  next.turn = (next.turn + 1) % next.seats.length
  next.die = 0
  next.phase = 'roll'
  return next
}

/** The scout on turn goes to a place. A tree: look under it. The camp: report (when allowed). Else the turn passes. */
export function goTo(s: ScoutState, place: number): ScoutState {
  const c = choices(s)
  if (!c.walk.includes(place) && !c.cloud.includes(place)) return s
  const next = clone(s)
  const me = next.seats[next.turn]!
  me.at = place
  if (treeAt(place) >= 0) {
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

/** At the camp: "it lies under this tree". `null` = say nothing and wait. */
export function report(s: ScoutState, tree: number | null): { state: ScoutState; right: boolean | null } {
  if (s.phase !== 'report') return { state: s, right: null }
  if (tree === null) return { state: endTurn(s), right: null }
  const next = clone(s)
  const me = next.seats[next.turn]!
  const right = next.under[tree] === quest(next)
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
/** What Lamby has kept in mind: tree index -> finding. She only knows what was shown to her. */
export type ScoutMind = Record<number, Finding>

/** She has seen under a tree: she keeps it in mind, or not (by her level). */
export function botSee(mind: ScoutMind, tree: number, finding: Finding, skill: number, rand: () => number = Math.random): ScoutMind {
  return rand() < 0.4 + skill * 0.6 ? { ...mind, [tree]: finding } : mind
}

export const botKnows = (s: ScoutState, mind: ScoutMind): number | null => {
  const hit = Object.entries(mind).find(([, f]) => f === quest(s))
  return hit ? Number(hit[0]) : null
}

/** Where Lamby goes: home to the camp when she knows the answer, else to a tree she does not know yet. */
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
  const unknown = all.filter((p) => treeAt(p) >= 0 && mind[treeAt(p)] === undefined)
  if (unknown.length) return pick(unknown)
  // nothing new in reach: towards the nearest tree she does not know
  const open = TREES.filter((b, i) => mind[i] === undefined && b !== me.at)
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
  if (!Array.isArray(s.under) || s.under.length !== TREES.length || !Array.isArray(s.quests) || !s.quests.length) return null
  if (s.seats.some((x) => !x || !Number.isInteger(x.at) || x.at < 0 || x.at >= PLACES.length || !Array.isArray(x.found))) return null
  return clone(s)
}
