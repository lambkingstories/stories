/**
 * "Die Kundschafter" (Anton 10.12.2026, rules reworked 12.12.2026): scouts walk through the promised land (Numbers 13) and keep in mind what lies under
 * which hiding place. The pure rules, so they can be tested; the screen is `views/app/AppFamilyScoutsView.vue`. An own game with an own map and own
 * rules (own names, own words; the names of other board games stand nowhere).
 *
 * Winding ways lead through the woods of the land. Beside them are twelve hiding places (trees, rocks, a cave, a village ...; in the code a "tree"),
 * in each lies one finding (mixed for every game). A scroll shows what Moses wants to know next, the same for everybody.
 * TWO dice are rolled. One walks with each die by itself (exactly that many steps; the way may turn round between the two) or with both together.
 * Whoever ends a walk on the field of a hiding place may look under it (alone); then the second die is still there to walk. Whoever knows where the
 * thing lies walks back to the camp and points at the hiding place: right, and the scroll is theirs; wrong, and one has to go out into the land again.
 * Ending on a field where another scout stands, one may send him back to the camp (else he is passed by).
 * Two equal numbers: instead of walking one asks for help (Anton 12.12.2026, everything biblical): the pillar of cloud (Exodus 13,21) leads to any hiding
 * place, the eagle's wings (Exodus 19,4) carry one straight to the camp, or Moses unrolls a new scroll (a new thing to look for).
 * Whoever has reported enough things first wins.
 */
export const FINDINGS = ['grapes', 'pomegranate', 'figs', 'honey', 'milk', 'olives', 'wheat', 'bread', 'well', 'brook', 'city', 'sandal'] as const
export type Finding = (typeof FINDINGS)[number]
export const SCOUT_GOALS = [3, 5] as const
export const SCOUT_PLAYERS_MIN = 2
export const SCOUT_PLAYERS_MAX = 4
/** Which counting the saved rounds were made with (a round of an older one is not taken up again). */
export const SCOUT_VERSION = 2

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
  /** False after a wrong report, until the scout has looked under a hiding place again. */
  mayReport: boolean
}

export type ScoutPhase = 'roll' | 'move' | 'peek' | 'report' | 'meet' | 'over'

export interface ScoutState {
  seats: Scout[]
  turn: number
  /** The two numbers of the roll (for showing them). */
  rolled: number[]
  /** The numbers not walked yet: 0 to 2. */
  dice: number[]
  /** Two equal numbers and nothing walked yet: help may be asked for. */
  help: boolean
  phase: ScoutPhase
  /** The scouts who stand where the one on turn has ended (phase `meet`). */
  meet: number[] | null
  /** What lies under the hiding place at `TREES[i]`. */
  under: Finding[]
  /** The findings Moses will still ask for; the first one is the scroll of now. */
  quests: Finding[]
  goal: number
  winner: number | null
  ver: number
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
    seats: Array.from({ length: n }, () => ({ at: CAMP, found: [], mayReport: true })),
    turn: 0,
    rolled: [],
    dice: [],
    help: false,
    phase: 'roll',
    meet: null,
    under: shuffled(FINDINGS, rand),
    quests: shuffled(FINDINGS, rand),
    goal,
    winner: null,
    ver: SCOUT_VERSION
  }
}

export const quest = (s: ScoutState): Finding => s.quests[0]!
/** The hiding place (index into TREES) at a field, or -1. */
export const treeAt = (place: number): number => TREES.indexOf(place)

const clone = (s: ScoutState): ScoutState => ({
  ...s,
  seats: s.seats.map((x) => ({ ...x, found: [...x.found] })),
  under: [...s.under],
  quests: [...s.quests],
  rolled: [...s.rolled],
  dice: [...s.dice],
  meet: s.meet ? [...s.meet] : null
})

/**
 * The ends of all walks of exactly `n` steps from a field, with one way to each end (the way never turns round within one walk) - the nodes of the
 * way are listed without the field one starts on.
 */
const WALKS = new Map<string, Map<number, number[]>>()
export function ends(from: number, n: number): Map<number, number[]> {
  const key = `${from}|${n}`
  const known = WALKS.get(key)
  if (known) return known
  // layer k: (field, field before it) -> how one came here
  let layer = new Map<string, string>([[`${from}:-1`, '']])
  const layers = [layer]
  for (let k = 1; k <= n; k++) {
    const next = new Map<string, string>()
    for (const at of layer.keys()) {
      const [node, before] = at.split(':').map(Number) as [number, number]
      for (const to of NEXT[node]!) {
        if (to === before) continue
        const id = `${to}:${node}`
        if (!next.has(id)) next.set(id, at)
      }
    }
    layers.push(next)
    layer = next
  }
  const out = new Map<number, number[]>()
  for (const id of layer.keys()) {
    const to = Number(id.split(':')[0])
    if (out.has(to)) continue
    const path: number[] = []
    let cur = id
    for (let k = n; k >= 1; k--) {
      path.unshift(Number(cur.split(':')[0]))
      cur = layers[k]!.get(cur)!
    }
    out.set(to, path)
  }
  WALKS.set(key, out)
  return out
}

/** One walk the scout on turn can make: where it ends, which of the remaining numbers it uses, and the fields on the way. */
export interface Move {
  to: number
  used: number[]
  path: number[]
}

/**
 * Everything the scout on turn can do with the numbers that are left: each die by itself, both together, or one after the other (the way may turn
 * round between them). Where an end can be reached in several ways, the walk that keeps the bigger number for later is taken.
 */
export function moves(s: ScoutState): Move[] {
  if (s.phase !== 'move') return []
  const from = s.seats[s.turn]!.at
  const d = s.dice
  const out = new Map<number, Move>()
  const add = (m: Move) => {
    if (m.to !== from && !out.has(m.to)) out.set(m.to, m)
  }
  const order = d.map((_, i) => i).sort((a, b) => d[a]! - d[b]!)
  for (const i of order) for (const [to, path] of ends(from, d[i]!)) add({ to, used: [i], path })
  if (d.length === 2) {
    for (const [to, path] of ends(from, d[0]! + d[1]!)) add({ to, used: [0, 1], path })
    for (const [i, j] of [[0, 1], [1, 0]] as const) {
      for (const [mid, first] of ends(from, d[i]!)) for (const [to, second] of ends(mid, d[j]!)) add({ to, used: [0, 1], path: [...first, ...second] })
    }
  }
  return [...out.values()]
}

/** The fields that can be tapped now. */
export const reachableNow = (s: ScoutState): number[] => moves(s).map((m) => m.to)

/** Two numbers are rolled. */
export function rolled(s: ScoutState, a: number, b: number): ScoutState {
  return { ...clone(s), rolled: [a, b], dice: [a, b], help: a === b, phase: 'move', meet: null }
}

export function endTurn(s: ScoutState): ScoutState {
  const next = clone(s)
  next.turn = (next.turn + 1) % next.seats.length
  next.rolled = []
  next.dice = []
  next.help = false
  next.meet = null
  next.phase = 'roll'
  return next
}

/** The walk is over: a scout who stands here may be sent back (not at the camp), else the next one is on turn. */
function ended(s: ScoutState): ScoutState {
  const place = s.seats[s.turn]!.at
  const rivals = s.seats.map((x, j) => (j !== s.turn && x.at === place ? j : -1)).filter((j) => j >= 0)
  if (place !== CAMP && rivals.length) return { ...s, dice: [], phase: 'meet', meet: rivals }
  return endTurn(s)
}

/** After a walk (and a look): the other number may still be walked, else the walk ends. */
export function carryOn(s: ScoutState): ScoutState {
  const next = clone(s)
  next.phase = 'move'
  next.help = false
  if (next.dice.length && moves(next).length) return next
  return ended(next)
}

/** The scout does not want to walk the number that is left (only after the first walk). */
export function finishWalk(s: ScoutState): ScoutState {
  if (s.phase !== 'move' || s.dice.length >= s.rolled.length) return s
  return ended({ ...clone(s), dice: [] })
}

/** The scout on turn walks to a field. A hiding place: look under it. The camp: report (when allowed). Else the other number, or the end. */
export function goTo(s: ScoutState, place: number): ScoutState {
  const m = moves(s).find((x) => x.to === place)
  if (!m) return s
  const next = clone(s)
  const me = next.seats[next.turn]!
  me.at = place
  next.dice = next.dice.filter((_, i) => !m.used.includes(i))
  next.help = false
  if (treeAt(place) >= 0) {
    me.mayReport = true
    next.phase = 'peek'
    return next
  }
  if (place === CAMP && me.mayReport) {
    next.phase = 'report'
    return next
  }
  return carryOn(next)
}

/** Help with two equal numbers: the pillar of cloud leads to any hiding place. */
export function helpCloud(s: ScoutState, place: number): ScoutState {
  const me = s.seats[s.turn]!
  if (!s.help || s.phase !== 'move' || treeAt(place) < 0 || place === me.at) return s
  const next = clone(s)
  next.seats[next.turn]!.at = place
  next.seats[next.turn]!.mayReport = true
  next.dice = []
  next.help = false
  next.phase = 'peek'
  return next
}

/** Help: the eagle's wings carry the scout straight to the camp. */
export function helpEagle(s: ScoutState): ScoutState {
  if (!s.help || s.phase !== 'move') return s
  const next = clone(s)
  const me = next.seats[next.turn]!
  me.at = CAMP
  next.dice = []
  next.help = false
  if (me.mayReport) {
    next.phase = 'report'
    return next
  }
  return endTurn(next)
}

/** Help: Moses unrolls a new scroll (another thing to look for); the turn passes. */
export function helpScroll(s: ScoutState, rand: () => number = Math.random): ScoutState {
  if (!s.help || s.phase !== 'move' || s.quests.length < 2) return s
  const next = clone(s)
  const k = 1 + Math.floor(rand() * (next.quests.length - 1))
  ;[next.quests[0], next.quests[k]] = [next.quests[k]!, next.quests[0]!]
  return endTurn(next)
}

/** On the field of other scouts: send them back to the camp, or let them be. */
export function meetDecide(s: ScoutState, send: boolean): ScoutState {
  if (s.phase !== 'meet' || !s.meet) return s
  const next = clone(s)
  if (send) for (const j of s.meet) next.seats[j]!.at = CAMP
  return endTurn(next)
}

/** At the camp: "it lies under this hiding place". `null` = say nothing and wait. */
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
/** What Lamby has kept in mind: hiding place index -> finding. She only knows what was shown to her. */
export type ScoutMind = Record<number, Finding>

/** She has seen under a hiding place: she keeps it in mind, or not (by her level). */
export function botSee(mind: ScoutMind, tree: number, finding: Finding, skill: number, rand: () => number = Math.random): ScoutMind {
  return rand() < 0.4 + skill * 0.6 ? { ...mind, [tree]: finding } : mind
}

export const botKnows = (s: ScoutState, mind: ScoutMind): number | null => {
  const hit = Object.entries(mind).find(([, f]) => f === quest(s))
  return hit ? Number(hit[0]) : null
}

/** Where Lamby goes: home to the camp when she knows the answer, else to a hiding place she does not know yet. */
export function botGo(s: ScoutState, mind: ScoutMind, skill: number, rand: () => number = Math.random): number {
  const all = reachableNow(s)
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
  // nothing new in reach: towards the nearest hiding place she does not know
  const open = TREES.filter((b, i) => mind[i] === undefined && b !== me.at)
  if (open.length) {
    const fromMe = distances(me.at)
    const aim = open.reduce((best, b) => (fromMe[b]! < fromMe[best]! ? b : best), open[0]!)
    const toAim = distances(aim)
    return all.reduce((best, p) => (toAim[p]! < toAim[best]! ? p : best), all[0]!)
  }
  return pick(all)
}

/** Whether Lamby asks for help with two equal numbers, and which. */
export type ScoutHelp = { kind: 'eagle' } | { kind: 'cloud'; place: number } | { kind: 'scroll' }
export function botHelp(s: ScoutState, mind: ScoutMind, skill: number, rand: () => number = Math.random): ScoutHelp | null {
  if (!s.help || s.phase !== 'move') return null
  const me = s.seats[s.turn]!
  if (botKnows(s, mind) !== null && me.mayReport && rand() < 0.4 + skill * 0.6) return { kind: 'eagle' }
  const unknown = TREES.filter((b, i) => mind[i] === undefined && b !== me.at)
  if (unknown.length && rand() < 0.3 + skill * 0.6) return { kind: 'cloud', place: unknown[Math.floor(rand() * unknown.length)]! }
  return null
}

/** On the field of another scout Lamby is gentle: the better she plays, the more often she sends him back. */
export const botSend = (skill: number, rand: () => number = Math.random): boolean => rand() < 0.15 + skill * 0.45

/** A kept round that is still whole. */
export function readScoutState(v: unknown): ScoutState | null {
  const s = v as ScoutState | null
  if (!s || !Array.isArray(s.seats) || s.seats.length < SCOUT_PLAYERS_MIN || s.seats.length > SCOUT_PLAYERS_MAX) return null
  if (s.ver !== SCOUT_VERSION) return null
  if (!['roll', 'move', 'peek', 'report', 'meet'].includes(s.phase) || !Number.isInteger(s.turn) || s.turn < 0 || s.turn >= s.seats.length) return null
  if (!Array.isArray(s.under) || s.under.length !== TREES.length || !Array.isArray(s.quests) || !s.quests.length) return null
  if (!Array.isArray(s.dice) || !Array.isArray(s.rolled)) return null
  if (s.seats.some((x) => !x || !Number.isInteger(x.at) || x.at < 0 || x.at >= PLACES.length || !Array.isArray(x.found))) return null
  if (s.phase === 'meet' && !s.meet) return null
  return clone(s)
}
