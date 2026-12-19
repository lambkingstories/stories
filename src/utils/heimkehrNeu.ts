/**
 * The pure parts of the three new games of "Die Heimkehr: Ein neues Haus für den HERRN" (id `heimkehr`, Ezra 1 to 6; the components only draw and listen):
 * 1. "Carry the bowls over" (`umladen`, field `vesselMove`, Ezra 1,6-8.11): the gold and silver bowls stand as a tower on the table and are to go onto the cart; the child carries only the top bowl of a place to
 *    another place, and a big bowl may never lie on a small one (a puzzle of the kind "tower of Hanoi", with a chest as a place in between). Table, chest, cart, the rule and the number of bowls are rules of
 *    the game, not words of the Bible (the Bible has 5400 vessels in Ezra 1,11 and other numbers in 1,9-10; the game names no number of the Bible).
 * 2. "The lever" (`hebebaum`, field `leverLift`, Ezra 3,7-8.10): a big block of stone is to be lifted over the edge of the pit; the builders push a long beam under it; the child slides the prop stone to one of nine
 *    plates and lets the builders press. The farther the prop is from the block, the higher the block rises, but the harder it is for the builders: both must be right (the law of the lever, found by trying).
 *    Beam, prop, plates, the golden line and every number are rules of the game, not words of the Bible.
 * 3. "The roll on the shelf" (`rollenregal`, field `rollShelf`, Ezra 5,3.6; 6,1-2): in the library of the castle of Ahmetha rolls lie in the niches of a shelf; clue cards say how the roll that is looked for looks (old
 *    or new, thin or thick, with a seal or without, not in the top row); the child taps the one roll that fits every clue. The rolls stay rolled up, nothing is ever read. The shelf, the marks and the clues are
 *    rules of the game, not words of the Bible.
 * All places are percent of the picture or the field (x of the width, y of the height). The arithmetic has no clock and no dice; nothing can be lost.
 */

export interface HkBox {
  x: number
  y: number
  w: number
  h: number
}

/** The width of a game field on a phone (pixels): the fields are at most 330 pixels wide. */
export const HEIMKEHR_FIELD_PX = 330
/** The smallest finger target (pixels). */
export const HEIMKEHR_TOUCH = 44
/** A round takes at most this long when the child plays calmly (milliseconds). */
export const HEIMKEHR_ROUND_MAX_MS = 90000
const pxW = (w: number) => (w / 100) * HEIMKEHR_FIELD_PX
const pxH = (h: number, ratio: number) => (h / 100) * (HEIMKEHR_FIELD_PX / ratio)
const inside = (b: HkBox): boolean => b.x >= -0.01 && b.y >= -0.01 && b.x + b.w <= 100.01 && b.y + b.h <= 100.01

// ================================================================ 1. carry the bowls over (`umladen`)

/** 0 the table, 1 the chest, 2 the cart. */
export type VesselPlace = 0 | 1 | 2
/** The bowls of the three places from the bottom to the top (size 1 is the smallest); in a legal state every stack gets smaller towards the top. */
export type VesselStacks = [number[], number[], number[]]
export interface VesselRound {
  hint: string
  /** The number of bowls: 3 or 4. */
  size: number
  stacks: VesselStacks
  goal: VesselPlace
}
/**
 * The game "Carry the bowls over" (`umladen`): the court of the palace of Babylon (`background`, 3:2, 1500 x 1000) with three places side by side: `places.table` (600 x 340), `places.chest` (600 x 340) and
 * `places.cart` (640 x 380); the bowls `bowls[0..3]` (`becken-1` ... `becken-4`, the smallest first; 132 x 60, 190 x 86, 255 x 116, 330 x 150) stand on them as a tower. The three columns are the finger targets (a bowl never
 * is one). `layout.at` are the middles of the three places (percent of the width), `layout.placeW` the width of a place picture (percent of the width), `layout.surface` the line where the lowest bowl
 * stands on each place (percent of the height of the field), `layout.stackW` the width of the biggest bowl (percent of the width), `layout.placeBottom` the bottom edge of the three place pictures (percent of the height).
 */
export interface VesselMoveGame {
  background: string
  ratio?: number
  places: { table: string; chest: string; cart: string }
  bowls: string[]
  layout: { at: [number, number, number]; placeW: number; placeBottom: number; surface: [number, number, number]; stackW: number }
  rounds: VesselRound[]
}

export const vesselClone = (s: VesselStacks): VesselStacks => [[...s[0]], [...s[1]], [...s[2]]]
const top = (a: readonly number[]): number | undefined => a[a.length - 1]
/** May the top bowl of place `from` be put on place `to` (a bowl is there, and `to` is empty or has a bigger bowl on top)? */
export function vesselCanMove(s: VesselStacks, from: VesselPlace, to: VesselPlace): boolean {
  if (from === to) return false
  const a = top(s[from])
  if (a === undefined) return false
  const b = top(s[to])
  return b === undefined || b > a
}
/** The stacks after the move, or null when it is not allowed. */
export function vesselMove(s: VesselStacks, from: VesselPlace, to: VesselPlace): VesselStacks | null {
  if (!vesselCanMove(s, from, to)) return null
  const n = vesselClone(s)
  n[to].push(n[from].pop()!)
  return n
}
/** Are all bowls on the goal place (the order is right by the rule)? */
export const vesselDone = (s: VesselStacks, goal: VesselPlace, size: number): boolean => s[goal].length === size
export const vesselLegal = (s: VesselStacks): boolean => s.every((a) => a.every((v, i) => i === 0 || a[i - 1]! > v))
const key = (s: VesselStacks): string => s.map((a) => a.join('.')).join('|')
/** The shortest way to the goal: a list of moves [from, to] (empty when done, null when the state is not legal or no way exists). */
export function vesselSolve(s: VesselStacks, goal: VesselPlace, size: number): [VesselPlace, VesselPlace][] | null {
  if (!vesselLegal(s)) return null
  if (vesselDone(s, goal, size)) return []
  const seen = new Map<string, { prev: string | null; move: [VesselPlace, VesselPlace] | null }>()
  seen.set(key(s), { prev: null, move: null })
  let frontier: VesselStacks[] = [s]
  while (frontier.length) {
    const next: VesselStacks[] = []
    for (const st of frontier) {
      for (const from of [0, 1, 2] as const)
        for (const to of [0, 1, 2] as const) {
          const m = vesselMove(st, from, to)
          if (!m || seen.has(key(m))) continue
          seen.set(key(m), { prev: key(st), move: [from, to] })
          if (vesselDone(m, goal, size)) {
            const out: [VesselPlace, VesselPlace][] = []
            let k: string | null = key(m)
            while (k !== null) {
              const e: { prev: string | null; move: [VesselPlace, VesselPlace] | null } = seen.get(k)!
              if (e.move) out.unshift(e.move)
              k = e.prev
            }
            return out
          }
          next.push(m)
        }
    }
    frontier = next
  }
  return null
}
/** How many different shortest ways there are (the number of paths with the least moves; 1 means the way is unique). */
export function vesselShortestCount(s: VesselStacks, goal: VesselPlace, size: number): number {
  const best = vesselSolve(s, goal, size)
  if (best === null) return 0
  if (best.length === 0) return 1
  const dist = new Map<string, number>([[key(s), 0]])
  const ways = new Map<string, number>([[key(s), 1]])
  let frontier: VesselStacks[] = [s]
  let total = 0
  for (let d = 1; d <= best.length && frontier.length; d++) {
    const next = new Map<string, VesselStacks>()
    for (const st of frontier)
      for (const from of [0, 1, 2] as const)
        for (const to of [0, 1, 2] as const) {
          const m = vesselMove(st, from, to)
          if (!m) continue
          const k = key(m)
          if (dist.has(k) && dist.get(k)! < d) continue
          dist.set(k, d)
          ways.set(k, (ways.get(k) ?? 0) + (ways.get(key(st)) ?? 0))
          next.set(k, m)
        }
    frontier = [...next.values()]
    // the ways to a state are complete only when every state of the level before has been added: the loop above adds level by level
    if (d === best.length) {
      for (const [k, st] of next) if (vesselDone(st, goal, size)) total += ways.get(k) ?? 0
    }
  }
  return total
}
/** What "Help me" shows: the first move of a shortest way from the state now (null when done). */
export function vesselHint(s: VesselStacks, goal: VesselPlace, size: number): [VesselPlace, VesselPlace] | null {
  const way = vesselSolve(s, goal, size)
  return way && way.length ? way[0]! : null
}
/**
 * The bowls that lie at their final place: on the goal place, with all bigger bowls under them (the order of the finished tower). The list holds the sizes. A small bowl on the cart above a gap does not count.
 */
export function vesselPlaced(s: VesselStacks, goal: VesselPlace, size: number): number[] {
  const a = s[goal]
  const out: number[] = []
  for (let k = 0; k < a.length; k++) {
    if (a[k] !== size - k) break
    out.push(a[k]!)
  }
  return out
}
/** All legal states of `size` bowls on three places (every bowl on any place, in the order the rule gives): 3^size. */
export function vesselAllStates(size: number): VesselStacks[] {
  const out: VesselStacks[] = []
  const total = 3 ** size
  for (let n = 0; n < total; n++) {
    const s: VesselStacks = [[], [], []]
    let m = n
    const pos: number[] = []
    for (let b = 0; b < size; b++) {
      pos.push(m % 3)
      m = Math.floor(m / 3)
    }
    for (let b = size; b >= 1; b--) s[pos[b - 1]!]!.push(b)
    out.push(s)
  }
  return out
}
/** The widths of the bowls as a share of the biggest one (the picture widths 132 : 190 : 255 : 330 are the same share as 40 : 58 : 77 : 100). */
export const VESSEL_BOWL_SHARE = [0.4, 0.58, 0.77, 1]
/** Height of a bowl picture as a share of its width (60 : 132, 86 : 190, 116 : 255, 150 : 330). */
export const VESSEL_BOWL_RATIO = 0.4545
/** A bowl sits in the bowl below it: each bowl rises by this share of its own height above the one below. */
export const VESSEL_NEST = 1 / 3
/** How far a lifted bowl rises (percent of the height of the field). */
export const VESSEL_LIFT = 11

/** The problems of the data of `umladen` (an empty list is good). */
export function vesselMoveProblems(game: VesselMoveGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  if (!game.background) out.push('no picture of the court')
  for (const k of ['table', 'chest', 'cart'] as const) if (!game.places[k]) out.push(`no picture of the place ${k}`)
  if (game.bowls.length !== 4 || game.bowls.some((b) => !b)) out.push('four pictures of bowls are needed')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ size: 3, moves: 7 }, { size: 4, moves: 10 }]
  const L = game.layout
  if (L.at.length !== 3 || L.at.some((x, i) => i > 0 && x <= L.at[i - 1]!)) out.push('the three places must lie from left to right')
  if (L.at.some((x) => x - L.placeW / 2 < -0.01 || x + L.placeW / 2 > 100.01)) out.push('a place lies outside the field')
  for (let i = 1; i < L.at.length; i++) if (L.at[i]! - L.at[i - 1]! < L.placeW) out.push('two places meet each other')
  if (pxW(L.placeW) < 100) out.push('a place is narrower than 100 pixels on a phone (it is the finger target)')
  if (pxW(L.stackW * VESSEL_BOWL_SHARE[0]!) < 28) out.push('the smallest bowl is narrower than 28 pixels on a phone')
  if (L.stackW > L.placeW + 0.01) out.push('the biggest bowl is wider than its place')
  // the tallest tower (four bowls, the top one lifted) must stay in the field: the biggest bowl is the highest picture
  const towerH = L.stackW * VESSEL_BOWL_RATIO * ratio
  if (Math.min(...L.surface) - towerH - VESSEL_LIFT < 1) out.push('a tower of four bowls with the top bowl lifted would leave the field at the top')
  if (L.surface.some((v) => v > L.placeBottom + 0.01 || v > 100)) out.push('the bowls would stand below the place pictures')
  if (L.placeBottom > 100 || L.placeBottom < 30) out.push('the places lie outside the field')
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && r.size !== w.size) out.push(`round ${n} needs ${w.size} bowls`)
    if (r.goal !== 2) out.push(`round ${n}: the goal is the cart`)
    const all = r.stacks.flat().sort((a, b) => a - b)
    if (JSON.stringify(all) !== JSON.stringify(Array.from({ length: r.size }, (_, k) => k + 1))) out.push(`round ${n}: the bowls are not 1 to ${r.size} once each`)
    if (!vesselLegal(r.stacks)) out.push(`round ${n}: a big bowl lies on a small one at the start`)
    if (vesselDone(r.stacks, r.goal, r.size)) out.push(`round ${n}: solved at the start`)
    if (vesselPlaced(r.stacks, r.goal, r.size).length > 0) out.push(`round ${n}: a bowl lies at its final place at the start`)
    const way = vesselSolve(r.stacks, r.goal, r.size)
    if (!way) out.push(`round ${n}: no way to the goal`)
    else {
      if (w && way.length !== w.moves) out.push(`round ${n}: the shortest way takes ${way.length} moves, ${w.moves} wanted`)
      if (vesselShortestCount(r.stacks, r.goal, r.size) !== 1) out.push(`round ${n}: the shortest way is not unique`)
      if (way.length * 8000 > HEIMKEHR_ROUND_MAX_MS) out.push(`round ${n}: lasts too long`)
      // the help leads to the goal in as many steps as the shortest way
      let s = r.stacks
      for (let k = 0; k < way.length; k++) {
        const h = vesselHint(s, r.goal, r.size)
        const m = h && vesselMove(s, h[0], h[1])
        if (!m) {
          out.push(`round ${n}: the help fails at step ${k + 1}`)
          break
        }
        s = m
      }
      if (!vesselDone(s, r.goal, r.size)) out.push(`round ${n}: the help does not lead to the goal`)
    }
  })
  // no state of 3 or 4 bowls is a dead end
  for (const size of [3, 4]) for (const st of vesselAllStates(size)) if (vesselSolve(st, 2, size) === null) out.push(`a state of ${size} bowls has no way to the goal`)
  return out
}

// ================================================================ 2. the lever (`hebebaum`)

export interface LeverStone {
  id: 'mittel' | 'flach' | 'gross'
  /** The picture of the block (`quader-mittel`, `quader-flach`, `quader-gross`). */
  image: string
  /** How heavy the block is (2, 1, 3). */
  weight: number
  /** How high it must rise (2, 2, 3); the golden line stands at this height. */
  need: number
  /** The plate the prop lies on at the start (1 to 9): never one that works. */
  start: number
  /** Does the text of a failed try say which way to push the prop (round 1 only)? */
  direction: boolean
}
export interface LeverRound {
  hint: string
  stones: LeverStone[]
}
/**
 * The game "The lever" (`hebebaum`): the building site on the temple mount from the side (`background`, 3:2, 1500 x 1000: the pit on the left, firm ground on the right). The code lays the block (`stone.image`,
 * 380 x 230 / 520 x 300 / 340 x 140), the beam (`beam`, 1200 x 100, one unit is a tenth of its length), the prop (`prop`, 190 x 150), nine plates (`plate`, 110 x 36), the builders (`men.ready` / `men.push`, 520 x 520)
 * and the two rollers (`roller`, 440 x 110) over it. `length` is the length of the beam in units (10, so that there are nine places), `strength` the force of the builders (4), `push` how far they press the end
 * down (4). Enough force: `weight * place <= strength * (length - place)`; high enough: `push * place >= need * (length - place)`. `layout` is in percent of the field: `ground` the line of the ground (percent of the height),
 * `beamX` and `beamW` the left end and the length of the beam, `menX` and `menW` the builders (the beam ends at their hands), `overlap` how far the right edge of every block reaches over the left end of the beam, `scale` the width of a picture pixel (percent of the width),
 * `unitH` the height of one unit of lifting (percent of the height), `pitX` and `pitY` (the lower edge of the block, percent of the height) where the block rolls to.
 */
export interface LeverLiftGame {
  background: string
  ratio?: number
  beam: string
  prop: string
  plate: string
  men: { ready: string; push: string }
  roller: string
  length: number
  strength: number
  push: number
  layout: { ground: number; beamX: number; beamW: number; menX: number; menW: number; overlap: number; scale: number; unitH: number; pitX: number; pitY: number }
  rounds: LeverRound[]
}
export type LeverResult = 'ok' | 'heavy' | 'low'
export const leverStrong = (g: Pick<LeverLiftGame, 'length' | 'strength'>, st: Pick<LeverStone, 'weight'>, place: number): boolean => st.weight * place <= g.strength * (g.length - place)
export const leverHigh = (g: Pick<LeverLiftGame, 'length' | 'push'>, st: Pick<LeverStone, 'need'>, place: number): boolean => g.push * place >= st.need * (g.length - place)
/** What happens when the builders press with the prop on `place`: the block is lifted to the golden line, the builders do not manage, or the block does not rise high enough. */
export function leverOutcome(g: Pick<LeverLiftGame, 'length' | 'strength' | 'push'>, st: Pick<LeverStone, 'weight' | 'need'>, place: number): LeverResult {
  if (!leverStrong(g, st, place)) return 'heavy'
  return leverHigh(g, st, place) ? 'ok' : 'low'
}
/** All places that work (1 to length - 1). */
export const leverWindow = (g: Pick<LeverLiftGame, 'length' | 'strength' | 'push'>, st: Pick<LeverStone, 'weight' | 'need'>): number[] =>
  Array.from({ length: g.length - 1 }, (_, k) => k + 1).filter((p) => leverOutcome(g, st, p) === 'ok')
/** How high the block would rise when the builders press (in units; the arithmetic of the lever: push * place / (length - place)). */
export const leverHeight = (g: Pick<LeverLiftGame, 'length' | 'push'>, place: number): number => (g.push * place) / (g.length - place)
/** What "Help me" shows: the nearest place that works (the lower one on a tie). */
export function leverHintPlace(g: Pick<LeverLiftGame, 'length' | 'strength' | 'push'>, st: Pick<LeverStone, 'weight' | 'need'>, place: number): number | null {
  const w = leverWindow(g, st)
  if (!w.length) return null
  return w.reduce((best, p) => (Math.abs(p - place) < Math.abs(best - place) ? p : best), w[0]!)
}
/** The way the prop must go to work: -1 towards the block (a smaller number), +1 away from it, 0 when it works. */
export function leverWay(g: Pick<LeverLiftGame, 'length' | 'strength' | 'push'>, st: Pick<LeverStone, 'weight' | 'need'>, place: number): -1 | 0 | 1 {
  const o = leverOutcome(g, st, place)
  return o === 'ok' ? 0 : o === 'heavy' ? -1 : 1
}
const LEVER_WANT = [
  { stones: [{ id: 'mittel', window: [4, 5, 6], direction: true }] },
  { stones: [{ id: 'flach', window: [4, 5, 6, 7, 8], direction: false }, { id: 'gross', window: [5], direction: false }] }
]

/** The problems of the data of `hebebaum` (an empty list is good). */
export function leverLiftProblems(game: LeverLiftGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  const L = game.layout
  if (!game.background) out.push('no picture of the site')
  if (!game.beam || !game.prop || !game.plate || !game.roller || !game.men.ready || !game.men.push) out.push('a picture is missing')
  if (game.length !== 10) out.push('the beam must be 10 units long (nine places)')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  if (L.beamX < 0 || L.beamX + L.beamW > 100.01) out.push('the beam lies outside the field')
  if (L.menX + L.menW > 100.01 || L.menX < L.beamX) out.push('the builders lie outside the field')
  if (L.ground < 40 || L.ground > 98) out.push('the ground lies somewhere strange')
  if (L.unitH <= 0 || L.scale <= 0) out.push('no size')
  if (L.overlap < 0 || L.overlap > 10) out.push('the block does not meet the beam')
  for (const w of [380, 520, 340]) if (L.beamX + L.overlap - w * L.scale < -0.01) out.push('a block would leave the field on the left')
  if (L.pitY < 40 || L.pitY > L.ground) out.push('the pit lies somewhere strange')
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = LEVER_WANT[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && r.stones.length !== w.stones.length) out.push(`round ${n} needs ${w.stones.length} blocks`)
    r.stones.forEach((st, k) => {
      const wk = w?.stones[k]
      const win = leverWindow(game, st)
      if (win.length === 0) out.push(`round ${n}, block ${st.id}: no place works`)
      if (win.some((p, j) => j > 0 && p !== win[j - 1]! + 1)) out.push(`round ${n}, block ${st.id}: the places that work are not side by side`)
      if (wk && JSON.stringify(win) !== JSON.stringify(wk.window)) out.push(`round ${n}, block ${st.id}: the places that work are ${win.join(',')}, ${wk.window.join(',')} wanted`)
      if (wk && st.id !== wk.id) out.push(`round ${n}: block ${k + 1} must be ${wk.id}`)
      if (wk && st.direction !== wk.direction) out.push(`round ${n}, block ${st.id}: direction ${wk.direction} wanted`)
      if (st.start < 1 || st.start > game.length - 1) out.push(`round ${n}, block ${st.id}: the start is not a place`)
      if (win.includes(st.start)) out.push(`round ${n}, block ${st.id}: the start already works`)
      // below the window only "not high enough", above it only "too heavy", never both
      for (let p = 1; p < game.length; p++) {
        const o = leverOutcome(game, st, p)
        if (win.length && p < win[0]! && o !== 'low') out.push(`round ${n}, block ${st.id}: place ${p} is below the window and not "low"`)
        if (win.length && p > win[win.length - 1]! && o !== 'heavy') out.push(`round ${n}, block ${st.id}: place ${p} is above the window and not "heavy"`)
        if (!leverStrong(game, st, p) && leverHigh(game, st, p) === false && win.length) out.push(`round ${n}, block ${st.id}: place ${p} fails both`)
      }
      // the help finds a place from every start
      for (let p = 1; p < game.length; p++) if (leverHintPlace(game, st, p) === null) out.push(`round ${n}, block ${st.id}: the help finds nothing`)
      // the golden line and the block fit into the field
      const hPx = L.unitH * st.need
      if (L.ground - hPx - 30 < 0) out.push(`round ${n}, block ${st.id}: the golden line leaves the field`)
    })
    if (i === 1 && r.stones.length === 2) {
      const [a, b] = r.stones
      if (!(leverWindow(game, b!).length === 1 && leverWindow(game, a!).length > 3)) out.push('round 2: the big block has one place, the flat one a wide window')
    }
    if (r.stones.length * 30000 > HEIMKEHR_ROUND_MAX_MS * 2) out.push(`round ${n}: lasts too long`)
  })
  // a bigger place means a higher and a heavier lift (monotone)
  for (let p = 2; p < game.length; p++) if (leverHeight(game, p) <= leverHeight(game, p - 1)) out.push('the height does not grow with the place')
  void ratio
  return out
}

// ================================================================ 3. the roll on the shelf (`rollenregal`)

export interface ShelfRoll {
  old: boolean
  thick: boolean
  seal: boolean
}
export type ShelfClue = { kind: 'old' | 'thick' | 'seal'; value: boolean } | { kind: 'notRow'; row: number }
export interface ShelfRound {
  hint: string
  /** The part of the picture that the field shows when it is narrower than the picture (`background-position-x`, percent). */
  focus?: number
  /** The picture of the wall: `wand-1` / `wand-2`, 1500 x 1000. */
  background: string
  cols: number
  rows: number
  /** The shelf in percent of the field (the cells of the niches are of equal size and lie in a regular grid, a cell is the niche with half of the gap around it). */
  box: HkBox
  /** The rolls row by row from the top, left to right. */
  rolls: ShelfRoll[]
  /** The index of the roll that is looked for. */
  target: number
  clues: ShelfClue[]
  /** Round 1: a tap on a clue darkens the rolls that do not fit it. */
  tool: boolean
}
/**
 * The game "The roll on the shelf" (`rollenregal`): the library of Ahmetha (`rounds[].background`, 3:2) with a shelf of empty niches; the code puts one roll (`rolls`: `rolle-neu-duenn` 240 x 60, `rolle-neu-dick` 240 x 100,
 * `rolle-alt-duenn`, `rolle-alt-dick`, all four with the string in the same place) into every niche, with the clay seal (`seal`, 60 x 60) on the string where a roll has one; `card` (360 x 200) is the picture of a clue
 * card and `desk` (640 x 300) the desk where the found roll is put (rolled up, never read). `layout.rollW` is the width of a roll in a niche (percent of the niche), `layout.sealAt` the middle of the seal on the roll.
 */
export interface RollShelfGame {
  /** Width / height of the field (default 1.5); a field that is not as wide as the picture shows a part of it, see `ShelfRound.focus`. */
  ratio?: number
  rounds: ShelfRound[]
  rolls: { newThin: string; newThick: string; oldThin: string; oldThick: string }
  seal: string
  card: string
  desk: string
  layout: { rollW: number; sealAt: { x: number; y: number }; sealW: number }
}

/** Does the roll in niche `index` (of `cols` columns) fit the clue? */
export function shelfMatches(roll: ShelfRoll, index: number, cols: number, clue: ShelfClue): boolean {
  if (clue.kind === 'notRow') return Math.floor(index / cols) !== clue.row
  if (clue.kind === 'old') return roll.old === clue.value
  if (clue.kind === 'thick') return roll.thick === clue.value
  return roll.seal === clue.value
}
/** The niches of the rolls that fit every clue of the list. */
export const shelfCandidates = (round: Pick<ShelfRound, 'rolls' | 'cols'>, clues: readonly ShelfClue[]): number[] =>
  round.rolls.map((_, i) => i).filter((i) => clues.every((c) => shelfMatches(round.rolls[i]!, i, round.cols, c)))
/** Does the roll in niche `index` fit all clues of the round? */
export const shelfFits = (round: ShelfRound, index: number): boolean => shelfCandidates(round, round.clues).includes(index)
/** The niches that stay light after the clues with the numbers in `applied` (a list of positions in `round.clues`). */
export const shelfLight = (round: ShelfRound, applied: readonly number[]): number[] => shelfCandidates(round, applied.map((k) => round.clues[k]!))
/** The niches that go dark when the clue `step` is applied after the clues 0 to step - 1 (for "Help me" and the test). */
export function shelfStepHelp(round: ShelfRound, step: number): number[] {
  const before = shelfLight(round, Array.from({ length: step }, (_, k) => k))
  const after = shelfLight(round, Array.from({ length: step + 1 }, (_, k) => k))
  return before.filter((i) => !after.includes(i))
}
/** The next clue that "Help me" applies (the first one not applied yet), or null when all are applied. */
export const shelfNextClue = (round: ShelfRound, applied: readonly number[]): number | null => round.clues.map((_, k) => k).find((k) => !applied.includes(k)) ?? null
/** Which of the four pictures a roll has. */
export const shelfPicture = (game: Pick<RollShelfGame, 'rolls'>, r: ShelfRoll): string =>
  r.old ? (r.thick ? game.rolls.oldThick : game.rolls.oldThin) : r.thick ? game.rolls.newThick : game.rolls.newThin
export const shelfSame = (a: ShelfRoll, b: ShelfRoll): boolean => a.old === b.old && a.thick === b.thick && a.seal === b.seal

/** The problems of the data of `rollenregal` (an empty list is good). */
export function rollShelfProblems(game: RollShelfGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  if (!game.rolls.newThin || !game.rolls.newThick || !game.rolls.oldThin || !game.rolls.oldThick) out.push('four pictures of rolls are needed')
  if (!game.seal || !game.card || !game.desk) out.push('a picture is missing')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  if (game.layout.rollW < 50 || game.layout.rollW > 100) out.push('the width of a roll in its niche is not sensible')
  const want = [{ cols: 3, rows: 2, clues: 2, tool: true }, { cols: 4, rows: 3, clues: 3, tool: false }]
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (!r.background) out.push(`round ${n} has no picture of the wall`)
    if (w && (r.cols !== w.cols || r.rows !== w.rows)) out.push(`round ${n} needs a shelf of ${w.cols} x ${w.rows}`)
    if (w && r.clues.length !== w.clues) out.push(`round ${n} needs ${w.clues} clues`)
    if (w && r.tool !== w.tool) out.push(`round ${n}: the tool must be ${w.tool}`)
    if (r.rolls.length !== r.cols * r.rows) out.push(`round ${n}: ${r.rolls.length} rolls for ${r.cols * r.rows} niches`)
    if (r.target < 0 || r.target >= r.rolls.length) out.push(`round ${n}: the target is not a niche`)
    if (!inside(r.box)) out.push(`round ${n}: the shelf lies outside the picture`)
    const cand = shelfCandidates(r, r.clues)
    if (cand.length !== 1 || cand[0] !== r.target) out.push(`round ${n}: ${cand.length} rolls fit every clue (exactly the target wanted)`)
    r.clues.forEach((_, k) => {
      const without = shelfCandidates(r, r.clues.filter((__, j) => j !== k))
      if (without.length < 2) out.push(`round ${n}: clue ${k + 1} is not needed`)
    })
    // no two neighbours (right, below) look the same
    r.rolls.forEach((a, k) => {
      const col = k % r.cols
      if (col < r.cols - 1 && shelfSame(a, r.rolls[k + 1]!)) out.push(`round ${n}: niches ${k} and ${k + 1} look the same`)
      if (k + r.cols < r.rolls.length && shelfSame(a, r.rolls[k + r.cols]!)) out.push(`round ${n}: niches ${k} and ${k + r.cols} look the same`)
    })
    // the help leads to the one roll step by step
    const steps = r.clues.map((_, k) => shelfLight(r, Array.from({ length: k + 1 }, (__, j) => j)).length)
    if (steps[steps.length - 1] !== 1) out.push(`round ${n}: the help does not end at one roll`)
    if (steps.some((v, k) => k > 0 && v >= steps[k - 1]!)) out.push(`round ${n}: a clue does not narrow the search`)
    if (i === 0 && JSON.stringify(steps) !== JSON.stringify([3, 1])) out.push(`round 1: the help goes ${steps.join(' to ')} (3 to 1 wanted)`)
    if (i === 1 && JSON.stringify(steps) !== JSON.stringify([6, 3, 1])) out.push(`round 2: the help goes ${steps.join(' to ')} (6 to 3 to 1 wanted)`)
    // the finger target: a niche is at least 44 pixels on a phone
    const nw = pxW(r.box.w / r.cols)
    const nh = pxH(r.box.h / r.rows, ratio)
    if (nw < HEIMKEHR_TOUCH || nh < HEIMKEHR_TOUCH) out.push(`round ${n}: a niche is ${nw.toFixed(0)} x ${nh.toFixed(0)} pixels, 44 wanted`)
    if (r.clues.some((c) => c.kind === 'notRow' && (c.row < 0 || c.row >= r.rows))) out.push(`round ${n}: a clue names a row that is not there`)
  })
  // round 2 has two identical rolls (the twins) of which the clue about the row tells one from the other
  const r2 = game.rounds[1]
  if (r2) {
    const twins: number[][] = []
    r2.rolls.forEach((a, k) => r2.rolls.forEach((b, j) => j > k && shelfSame(a, b) && twins.push([k, j])))
    const pair = twins.find(([k, j]) => k === r2.target || j === r2.target)
    if (!pair) out.push('round 2: the roll that is looked for has no twin')
    else {
      const rows = pair.map((x) => Math.floor(x / r2.cols))
      if (rows[0] === rows[1]) out.push('round 2: the twins lie in the same row')
      if (!r2.clues.some((c) => c.kind === 'notRow')) out.push('round 2: no clue about the row tells the twins apart')
    }
  }
  return out
}
