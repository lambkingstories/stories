/**
 * The pure parts of the two new games of "Hiob: Mein Auge hat dich gesehen" (id `hiob`, Job 1 to 42; the components only draw and listen):
 * 1. "Jugs for the meal" (`umfuellen`, field `decant`, Job 1,4): two clay jugs without marks hold a different number of cups (3 and 5); only three things are allowed: fill a jug at the well, empty a jug into the trough,
 *    pour one jug into the other (until the one is empty or the other is full). In the big jug the water is to reach exactly to the golden ring. A small plan, a way that leads astray is possible, nothing is ever lost,
 *    and every state has a way out. Jugs, cups, well, trough, ring and the amounts are rules of the game, not words of the Bible (the Bible says only "to eat and to drink").
 * 2. "The stack of bread for the guests" (`brotturm`, field `breadTower`, Job 42,11): flatbreads of different sizes lie as a stack on a board; a tap on a loaf lets the paddle turn that loaf over together with all the loaves
 *    above it (the puzzle "pancake sorting"); at the end the smallest loaf is on top and the biggest at the bottom. Board, paddle, loaves, the sizes and the rule are rules of the game, not words of the Bible
 *    (the Bible says only that they "did eat" with him in his house); the game never says "turn" in the sense of the title of stage 8 and never counts the loaves of a gift.
 * All places are percent of the field (x of the width, y of the height). The arithmetic has no clock and no dice; nothing can be lost and every move can be taken back.
 */

/** The width of a game field on a phone (pixels): the fields are at most 330 pixels wide. */
export const HIOB_FIELD_PX = 330
/** The smallest finger target (pixels). */
export const HIOB_TOUCH = 44
/** The smallest reading size of a cup or of a ring (pixels). */
export const HIOB_SMALL_PX = 24
/** A round takes at most this long when the child plays calmly (milliseconds). */
export const HIOB_ROUND_MAX_MS = 90000
const pxW = (w: number) => (w / 100) * HIOB_FIELD_PX

// ================================================================ 1. jugs for the meal (`umfuellen`)

/** The cups in the small jug and in the big jug. */
export type DecantState = [number, number]
export type DecantJug = 0 | 1
/** A move: fill a jug at the well, empty a jug into the trough, pour one jug into the other. */
export type DecantMove = { kind: 'fill'; jug: DecantJug } | { kind: 'empty'; jug: DecantJug } | { kind: 'pour'; from: DecantJug; to: DecantJug }
export interface DecantRound {
  hint: string
  /** Cups each jug holds: [small, big]. */
  caps: [number, number]
  /** The ring in the big jug: this many cups. */
  target: number
  /** The shortest way (test and stars): 2 and 6. */
  best: number
}
/**
 * The layout of the field (percent): four columns side by side are the finger targets (the well, the small jug, the big jug, the trough; their widths add up to 100); the jug pictures stand with their bottom at `ground`
 * (percent of the height), the cups lie in a row above each jug from `cupTop` (one value per jug) on, the well and the trough stand at their column with their bottom at `well.bottom` / `trough.bottom`.
 */
export interface DecantLayout {
  cols: [number, number, number, number]
  ground: number
  jugW: [number, number]
  cupW: number
  /** Top of the row of cups of the small jug and of the big jug (percent of the height); each row stands right above its jug. */
  cupTop: [number, number]
  well: { w: number; bottom: number }
  trough: { w: number; bottom: number }
}
/**
 * The painted pictures stand a little above the lower edge of their canvas (the sprites are fitted into their canvas one by one): the share of the picture height that is empty below the visible foot of the
 * small jug, the big jug, the well and the trough (measured on the painted pictures, `tools/_massen_hiob.json`). The code lets the VISIBLE foot stand at `ground` / `bottom`.
 */
export const DECANT_FOOT = { jug: [12 / 340, 38 / 460] as [number, number], well: 19 / 520, trough: 36 / 260 }
/**
 * The game "Jugs for the meal" (`umfuellen`): the yard of Job's farm (`background`, 3:2, 1500 x 1000), `jugs` (`krug-klein` 280 x 340, `krug-gross` 340 x 460), `cup.empty` and `cup.full` (120 x 140), `ring` (150 x 170, flat
 * around one cup), `well` (420 x 520) and `trough` (520 x 260). The four columns are the finger targets (a picture never is one).
 */
export interface DecantGame {
  background: string
  ratio?: number
  jugs: [string, string]
  cup: { empty: string; full: string }
  ring: string
  well: string
  trough: string
  layout: DecantLayout
  rounds: DecantRound[]
}

/** Height of the picture as a share of its width: small jug, big jug. */
export const DECANT_JUG_RATIO: [number, number] = [340 / 280, 460 / 340]
export const DECANT_CUP_RATIO = 140 / 120
/** The ring is a little wider than the cup it lies around. */
export const DECANT_RING_SHARE = 1.25
export const DECANT_RING_RATIO = 170 / 150
export const DECANT_WELL_RATIO = 520 / 420
export const DECANT_TROUGH_RATIO = 260 / 520

const dkey = (s: DecantState): string => `${s[0]}.${s[1]}`
/** The move changes the state (a fill of a full jug, an emptying of an empty jug and a pour from an empty jug or into a full one change nothing). */
export function decantApply(s: DecantState, caps: [number, number], m: DecantMove): DecantState | null {
  const n: DecantState = [s[0], s[1]]
  if (m.kind === 'fill') {
    if (s[m.jug] >= caps[m.jug]) return null
    n[m.jug] = caps[m.jug]
  } else if (m.kind === 'empty') {
    if (s[m.jug] <= 0) return null
    n[m.jug] = 0
  } else {
    if (m.from === m.to) return null
    const x = Math.min(s[m.from], caps[m.to] - s[m.to])
    if (x <= 0) return null
    n[m.from] = s[m.from] - x
    n[m.to] = s[m.to] + x
  }
  return n
}
/** All moves that change the state, in a fixed order. */
export function decantMoves(s: DecantState, caps: [number, number]): DecantMove[] {
  const all: DecantMove[] = [
    { kind: 'fill', jug: 0 },
    { kind: 'fill', jug: 1 },
    { kind: 'empty', jug: 0 },
    { kind: 'empty', jug: 1 },
    { kind: 'pour', from: 0, to: 1 },
    { kind: 'pour', from: 1, to: 0 }
  ]
  return all.filter((m) => decantApply(s, caps, m) !== null)
}
export const decantDone = (s: DecantState, target: number): boolean => s[1] === target
export const decantMoveEquals = (a: DecantMove, b: DecantMove): boolean => JSON.stringify(a) === JSON.stringify(b)
/** The shortest way to the goal (the ring in the big jug): a list of moves (empty when done, null when no way exists). */
export function decantSolve(s: DecantState, caps: [number, number], target: number): DecantMove[] | null {
  if (decantDone(s, target)) return []
  const seen = new Map<string, { prev: string | null; move: DecantMove | null }>([[dkey(s), { prev: null, move: null }]])
  let frontier: DecantState[] = [s]
  while (frontier.length) {
    const next: DecantState[] = []
    for (const st of frontier)
      for (const m of decantMoves(st, caps)) {
        const t = decantApply(st, caps, m)!
        if (seen.has(dkey(t))) continue
        seen.set(dkey(t), { prev: dkey(st), move: m })
        if (decantDone(t, target)) {
          const out: DecantMove[] = []
          let k: string | null = dkey(t)
          while (k !== null) {
            const e: { prev: string | null; move: DecantMove | null } = seen.get(k)!
            if (e.move) out.unshift(e.move)
            k = e.prev
          }
          return out
        }
        next.push(t)
      }
    frontier = next
  }
  return null
}
/** How many different shortest ways there are (1 means the way is unique). */
export function decantShortestCount(s: DecantState, caps: [number, number], target: number): number {
  const best = decantSolve(s, caps, target)
  if (best === null) return 0
  if (best.length === 0) return 1
  const dist = new Map<string, number>([[dkey(s), 0]])
  const ways = new Map<string, number>([[dkey(s), 1]])
  let frontier: DecantState[] = [s]
  let total = 0
  for (let d = 1; d <= best.length && frontier.length; d++) {
    const next = new Map<string, DecantState>()
    for (const st of frontier)
      for (const m of decantMoves(st, caps)) {
        const t = decantApply(st, caps, m)!
        const k = dkey(t)
        if (dist.has(k) && dist.get(k)! < d) continue
        dist.set(k, d)
        ways.set(k, (ways.get(k) ?? 0) + (ways.get(dkey(st)) ?? 0))
        next.set(k, t)
      }
    frontier = [...next.values()]
    if (d === best.length) for (const [k, st] of next) if (decantDone(st, target)) total += ways.get(k) ?? 0
  }
  return total
}
/** What "Help me" shows: the first move of a shortest way from the state now (null when done). */
export function decantHint(s: DecantState, caps: [number, number], target: number): DecantMove | null {
  const way = decantSolve(s, caps, target)
  return way && way.length ? way[0]! : null
}
/** The jug a move starts from (the one to tap first). */
export const decantSource = (m: DecantMove): DecantJug => (m.kind === 'pour' ? m.from : m.jug)
/** All states that can be reached from nothing (both jugs empty). */
export function decantReachable(caps: [number, number]): DecantState[] {
  const seen = new Map<string, DecantState>([['0.0', [0, 0]]])
  let frontier: DecantState[] = [[0, 0]]
  while (frontier.length) {
    const next: DecantState[] = []
    for (const st of frontier)
      for (const m of decantMoves(st, caps)) {
        const t = decantApply(st, caps, m)!
        if (!seen.has(dkey(t))) {
          seen.set(dkey(t), t)
          next.push(t)
        }
      }
    frontier = next
  }
  return [...seen.values()]
}
/** The height of a picture in percent of the height of the field. */
export const decantPicH = (wPercent: number, ratioOfPicture: number, fieldRatio: number): number => wPercent * ratioOfPicture * fieldRatio

/** The problems of the data of `umfuellen` (an empty list is good). */
export function decantProblems(game: DecantGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  const L = game.layout
  if (!game.background) out.push('no picture of the yard')
  if (game.jugs.length !== 2 || game.jugs.some((j) => !j)) out.push('two pictures of jugs are needed')
  if (!game.cup.empty || !game.cup.full) out.push('two pictures of a cup are needed')
  if (!game.ring || !game.well || !game.trough) out.push('pictures of the ring, the well and the trough are needed')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ target: 2, moves: 2 }, { target: 4, moves: 6 }]
  if (Math.abs(L.cols.reduce((a, b) => a + b, 0) - 100) > 0.01) out.push('the four columns do not add up to 100 percent')
  L.cols.forEach((c, i) => {
    if (pxW(c) < HIOB_TOUCH) out.push(`column ${i + 1} is narrower than ${HIOB_TOUCH} pixels on a phone (it is the finger target)`)
  })
  if (pxW(L.cupW) < HIOB_SMALL_PX) out.push(`a cup is narrower than ${HIOB_SMALL_PX} pixels on a phone`)
  if (pxW(L.cupW * DECANT_RING_SHARE) < HIOB_SMALL_PX) out.push('the ring is too small')
  const centre = (c: number) => L.cols.slice(0, c).reduce((a, b) => a + b, 0) + L.cols[c]! / 2
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (r.caps[0] !== 3 || r.caps[1] !== 5) out.push(`round ${n}: the jugs hold 3 and 5 cups`)
    if (w && r.target !== w.target) out.push(`round ${n}: the ring sits at cup ${w.target}`)
    if (r.target < 1 || r.target > r.caps[1]) out.push(`round ${n}: the ring is not in the big jug`)
    const way = decantSolve([0, 0], r.caps, r.target)
    if (!way) out.push(`round ${n}: no way to the ring`)
    else {
      if (way.length !== r.best) out.push(`round ${n}: the shortest way takes ${way.length} moves, the data say ${r.best}`)
      if (w && way.length !== w.moves) out.push(`round ${n}: the shortest way takes ${way.length} moves, ${w.moves} wanted`)
      if (decantShortestCount([0, 0], r.caps, r.target) !== 1) out.push(`round ${n}: the shortest way is not unique`)
      if (way.length * 8000 > HIOB_ROUND_MAX_MS) out.push(`round ${n}: lasts too long`)
      // the help leads to the ring in as many steps as the shortest way
      let s: DecantState = [0, 0]
      for (let k = 0; k < way.length; k++) {
        const h = decantHint(s, r.caps, r.target)
        const m = h && decantApply(s, r.caps, h)
        if (!m) {
          out.push(`round ${n}: the help fails at step ${k + 1}`)
          break
        }
        s = m
      }
      if (!decantDone(s, r.target)) out.push(`round ${n}: the help does not lead to the ring`)
    }
    // every state that can be reached has a way to the ring (nobody gets stuck)
    for (const st of decantReachable(r.caps)) if (decantSolve(st, r.caps, r.target) === null) out.push(`round ${n}: the state ${st.join('/')} has no way to the ring`)
    // the row of cups of a jug lies inside its column
    r.caps.forEach((cap, k) => {
      const col = L.cols[k + 1]!
      if (cap * L.cupW > col + 0.01) out.push(`round ${n}: the ${cap} cups of jug ${k + 1} do not fit into their column`)
    })
  })
  // the jug pictures lie inside their columns and below the cups; every picture lies inside the field
  ;([0, 1] as const).forEach((k) => {
    const col = L.cols[k + 1]!
    if (L.jugW[k] > col + 0.01) out.push(`jug ${k + 1} is wider than its column`)
    const jugH = decantPicH(L.jugW[k], DECANT_JUG_RATIO[k], ratio)
    const top = L.ground + DECANT_FOOT.jug[k] * jugH - jugH
    if (L.ground + DECANT_FOOT.jug[k] * jugH > 100.01) out.push(`jug ${k + 1} leaves the field at the bottom`)
    const cupBottom = L.cupTop[k] + decantPicH(L.cupW, DECANT_CUP_RATIO, ratio)
    if (top < cupBottom + 1) out.push(`jug ${k + 1} reaches into its row of cups`)
    if (top < 0) out.push(`jug ${k + 1} leaves the field at the top`)
    const x = centre(k + 1)
    if (x - L.jugW[k] / 2 < -0.01 || x + L.jugW[k] / 2 > 100.01) out.push(`jug ${k + 1} leaves the field at the side`)
  })
  if (L.ground > 100 || L.ground < 40) out.push('the jugs stand outside the field')
  if (L.cupTop.some((c) => c < 0 || c + decantPicH(L.cupW, DECANT_CUP_RATIO, ratio) > L.ground)) out.push('the cups lie outside the field')
  if (L.well.w > L.cols[0] + 0.01) out.push('the well is wider than its column')
  if (L.trough.w > L.cols[3] + 0.01) out.push('the trough is wider than its column')
  const wellH = decantPicH(L.well.w, DECANT_WELL_RATIO, ratio)
  const troughH = decantPicH(L.trough.w, DECANT_TROUGH_RATIO, ratio)
  if (L.well.bottom + DECANT_FOOT.well * wellH > 100.01 || L.well.bottom - wellH < 0) out.push('the well lies outside the field')
  if (L.trough.bottom + DECANT_FOOT.trough * troughH > 100.01 || L.trough.bottom - troughH < 0) out.push('the trough lies outside the field')
  return out
}

// ================================================================ 2. the stack of bread for the guests (`brotturm`)

/** The loaves of the stack from the top to the bottom; size 1 is the smallest. */
export type BreadStack = number[]
export interface BreadRound {
  hint: string
  /** From the top to the bottom, size 1 = the smallest: round 1 [4, 2, 1, 3], round 2 [3, 5, 1, 4, 2]. */
  stack: BreadStack
  /** The shortest way (test and stars): 3 and 5. */
  best: number
}
/**
 * The layout of the field (percent): the board `board` lies at the middle x `boardX` with the width `boardW` and its top edge at `boardTop` (percent of the height); the loaves stand on it, one row each of `pitch`
 * percent of the height (at least 44 pixels), centred at `loafX`; the widest loaf is `loafW` wide; `paddleW` is the width of the paddle (it lies at its resting place `paddleRest` = {x, y} = left edge and top edge).
 */
export interface BreadLayout {
  boardX: number
  boardW: number
  boardTop: number
  loafX: number
  loafW: number
  pitch: number
  paddleW: number
  paddleRest: { x: number; y: number }
}
/**
 * The game "The stack of bread for the guests" (`brotturm`): the table in the yard of Job's house in the morning light (`background`, 3:2, 1500 x 1000), `board` (700 x 110), `paddle` (460 x 150) and the five loaves
 * `loaves[0..4]` (`fladen-1` ... `fladen-5`, 220 x 90, 300 x 120, 380 x 150, 460 x 180, 540 x 210). The rows of the stack are the finger targets (a picture never is one).
 */
export interface BreadTowerGame {
  background: string
  ratio?: number
  board: string
  paddle: string
  loaves: string[]
  layout: BreadLayout
  rounds: BreadRound[]
}
/** The canvas widths of the five loaf pictures (the sprites are fitted into their canvas one by one, so the visible width is smaller). */
export const BREAD_CANVAS_W = [220, 300, 380, 460, 540]
/** The VISIBLE widths of the painted loaves (measured: 204 : 247 : 312 : 377 : 450 = 45 : 55 : 69 : 84 : 100 of the widest). `layout.loafW` is the visible width of the widest loaf. */
export const BREAD_VISIBLE_W = [204, 247, 312, 377, 450]
/** The visible width of a loaf as a share of the widest one. */
export const BREAD_WIDTH_SHARE = BREAD_VISIBLE_W.map((w) => w / 450)
/** Height of a loaf picture (canvas) as a share of its canvas width. */
export const BREAD_RATIO = [90 / 220, 120 / 300, 150 / 380, 180 / 460, 210 / 540]
export const BREAD_BOARD_RATIO = 110 / 700
/** The share of the board picture above its visible top edge (the loaves stand on that edge). */
export const BREAD_BOARD_TOP_PAD = 9 / 110
export const BREAD_PADDLE_RATIO = 150 / 460

/** The stack after the top `k` loaves (and the loaf at place `k`) have been turned over: their order is reversed. A tap on the top loaf (k = 1) changes nothing. */
export function breadFlip(stack: readonly number[], k: number): BreadStack {
  const n = stack.length
  const c = Math.max(0, Math.min(n, Math.floor(k)))
  return [...stack.slice(0, c).reverse(), ...stack.slice(c)]
}
export const breadCanFlip = (stack: readonly number[], k: number): boolean => k >= 2 && k <= stack.length
/** Is the whole stack in order: the smallest on top, the biggest at the bottom? */
export const breadSorted = (stack: readonly number[]): boolean => stack.every((v, i) => v === i + 1)
/**
 * The number of loaves that lie at their final place at the bottom: the biggest at the very bottom, then the second biggest and so on without a gap (a loaf above a gap does not count).
 */
export function breadSettled(stack: readonly number[]): number {
  const n = stack.length
  let c = 0
  for (let i = n - 1; i >= 0; i--) {
    if (stack[i] !== i + 1) break
    c++
  }
  return c
}
/** The sizes of the loaves that lie at their final place at the bottom. */
export const breadPlaced = (stack: readonly number[]): number[] => stack.slice(stack.length - breadSettled(stack))
const bkey = (s: readonly number[]): string => s.join('.')
/** The shortest way: the places to tap (k = 2 ... n, counted from the top), empty when sorted, null when no way exists. */
export function breadSolve(stack: readonly number[]): number[] | null {
  if (breadSorted(stack)) return []
  const seen = new Map<string, { prev: string | null; k: number }>([[bkey(stack), { prev: null, k: 0 }]])
  let frontier: BreadStack[] = [[...stack]]
  while (frontier.length) {
    const next: BreadStack[] = []
    for (const st of frontier)
      for (let k = 2; k <= st.length; k++) {
        const t = breadFlip(st, k)
        if (seen.has(bkey(t))) continue
        seen.set(bkey(t), { prev: bkey(st), k })
        if (breadSorted(t)) {
          const out: number[] = []
          let key: string | null = bkey(t)
          while (key !== null) {
            const e: { prev: string | null; k: number } = seen.get(key)!
            if (e.prev !== null) out.unshift(e.k)
            key = e.prev
          }
          return out
        }
        next.push(t)
      }
    frontier = next
  }
  return null
}
/** How many different shortest ways there are (1 means the way is unique). */
export function breadShortestCount(stack: readonly number[]): number {
  const best = breadSolve(stack)
  if (best === null) return 0
  if (best.length === 0) return 1
  const dist = new Map<string, number>([[bkey(stack), 0]])
  const ways = new Map<string, number>([[bkey(stack), 1]])
  let frontier: BreadStack[] = [[...stack]]
  let total = 0
  for (let d = 1; d <= best.length && frontier.length; d++) {
    const next = new Map<string, BreadStack>()
    for (const st of frontier)
      for (let k = 2; k <= st.length; k++) {
        const t = breadFlip(st, k)
        const key = bkey(t)
        if (dist.has(key) && dist.get(key)! < d) continue
        dist.set(key, d)
        ways.set(key, (ways.get(key) ?? 0) + (ways.get(bkey(st)) ?? 0))
        next.set(key, t)
      }
    frontier = [...next.values()]
    if (d === best.length) for (const [key, st] of next) if (breadSorted(st)) total += ways.get(key) ?? 0
  }
  return total
}
/** What "Help me" shows: the loaf to tap next, as a place counted from the top (null when sorted). */
export function breadHint(stack: readonly number[]): number | null {
  const way = breadSolve(stack)
  return way && way.length ? way[0]! : null
}
/** All orders of `n` loaves. */
export function breadAll(n: number): BreadStack[] {
  const out: BreadStack[] = []
  const rec = (rest: number[], cur: number[]) => {
    if (!rest.length) out.push(cur)
    else rest.forEach((v, i) => rec([...rest.slice(0, i), ...rest.slice(i + 1)], [...cur, v]))
  }
  rec(Array.from({ length: n }, (_, i) => i + 1), [])
  return out
}
/** The width of the PICTURE (canvas) of a loaf of size `s` in percent of the field. */
export const breadLoafW = (L: Pick<BreadLayout, 'loafW'>, s: number): number => (L.loafW * BREAD_CANVAS_W[s - 1]!) / 450
/** The visible width of a loaf of size `s` in percent of the field. */
export const breadLoafVisibleW = (L: Pick<BreadLayout, 'loafW'>, s: number): number => L.loafW * BREAD_WIDTH_SHARE[s - 1]!
export const breadLoafH = (L: Pick<BreadLayout, 'loafW'>, s: number, fieldRatio: number): number => breadLoafW(L, s) * BREAD_RATIO[s - 1]! * fieldRatio

/** The problems of the data of `brotturm` (an empty list is good). */
export function breadTowerProblems(game: BreadTowerGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  const L = game.layout
  const fieldH = HIOB_FIELD_PX / ratio
  if (!game.background) out.push('no picture of the table')
  if (!game.board || !game.paddle) out.push('pictures of the board and the paddle are needed')
  if (game.loaves.length !== 5 || game.loaves.some((b) => !b)) out.push('five pictures of loaves are needed')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ size: 4, flips: 3 }, { size: 5, flips: 5 }]
  const rowPx = (L.pitch / 100) * fieldH
  if (rowPx < HIOB_TOUCH) out.push(`a row of the stack is only ${Math.round(rowPx)} pixels high on a phone (it is the finger target, ${HIOB_TOUCH} wanted)`)
  if ((breadLoafVisibleW(L, 1) / 100) * HIOB_FIELD_PX < 40) out.push('the smallest loaf is narrower than 40 pixels on a phone')
  // the widest loaf is more than twice as wide as the smallest one at a glance
  if (BREAD_WIDTH_SHARE[0]! > 0.46) out.push('the sizes are not different enough')
  if (L.loafX - breadLoafW(L, 5) / 2 < -0.01 || L.loafX + breadLoafW(L, 5) / 2 > 100.01) out.push('the widest loaf leaves the field')
  if (L.boardX - L.boardW / 2 < -0.01 || L.boardX + L.boardW / 2 > 100.01) out.push('the board leaves the field')
  if (L.boardW < L.loafW) out.push('the board is narrower than the widest loaf')
  const boardH = L.boardW * BREAD_BOARD_RATIO * ratio
  if (L.boardTop + boardH * (1 - BREAD_BOARD_TOP_PAD) > 100.01) out.push('the board leaves the field at the bottom')
  const most = Math.max(...game.rounds.map((r) => r.stack.length))
  if (L.boardTop - (most - 1) * L.pitch - breadLoafH(L, most, ratio) < 0) out.push('the stack leaves the field at the top')
  const paddleH = L.paddleW * BREAD_PADDLE_RATIO * ratio
  if (L.paddleRest.x < -0.01 || L.paddleRest.x + L.paddleW > 100.01 || L.paddleRest.y < 0 || L.paddleRest.y + paddleH > 100.01) out.push('the paddle leaves the field')
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && r.stack.length !== w.size) out.push(`round ${n} needs ${w.size} loaves`)
    const sorted = [...r.stack].sort((a, b) => a - b)
    if (JSON.stringify(sorted) !== JSON.stringify(Array.from({ length: r.stack.length }, (_, k) => k + 1))) out.push(`round ${n}: the loaves are not 1 to ${r.stack.length} once each`)
    if (breadSorted(r.stack)) out.push(`round ${n}: sorted at the start`)
    if (breadSettled(r.stack) > 0) out.push(`round ${n}: a loaf lies at its final place at the start`)
    const way = breadSolve(r.stack)
    if (!way) out.push(`round ${n}: no way`)
    else {
      if (way.length !== r.best) out.push(`round ${n}: the shortest way takes ${way.length} turns, the data say ${r.best}`)
      if (w && way.length !== w.flips) out.push(`round ${n}: the shortest way takes ${way.length} turns, ${w.flips} wanted`)
      if (breadShortestCount(r.stack) !== 1) out.push(`round ${n}: the shortest way is not unique`)
      if (way.length * 12000 > HIOB_ROUND_MAX_MS) out.push(`round ${n}: lasts too long`)
      // the help leads to the goal in as many steps as the shortest way
      let s: BreadStack = r.stack
      for (let k = 0; k < way.length; k++) {
        const h = breadHint(s)
        if (h === null) {
          out.push(`round ${n}: the help fails at step ${k + 1}`)
          break
        }
        s = breadFlip(s, h)
      }
      if (!breadSorted(s)) out.push(`round ${n}: the help does not lead to the goal`)
    }
  })
  // every order of 4 and 5 loaves has a way (every turn can be turned back: nobody gets stuck)
  for (const size of [4, 5]) for (const st of breadAll(size)) if (breadSolve(st) === null) out.push(`an order of ${size} loaves has no way`)
  return out
}
