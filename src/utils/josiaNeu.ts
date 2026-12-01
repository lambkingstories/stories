/**
 * The pure parts of the three new games of "Josia: Das Buch im Haus des HERRN" (id `josia`, 2 Kings 22 and 23, 2 Chronicles 34 and 35); the components only draw and listen:
 * 1. "Layer by layer" (`mauerwerk`, field `wallwork`, 2 Kings 22,5-6; 2 Chronicles 34,10-12): a row of the wall of the house of the LORD is missing; the child lays the pieces (one, two or three units wide)
 *    into the gap from left to right so that no joint lies exactly above or below a joint of the row next to it (the bond of a mason). The bond, the lengths and the number of pieces are rules of the game,
 *    not words of the Bible.
 * 2. "Take the money out" (`herausnehmen`, field `moneyOut`, 2 Chronicles 34,14; 2 Kings 22,9): from above the little bags of money lie close together in a chest; every one has a loop that shows where it can be
 *    pulled out, and it only goes when nothing lies in its way. When the money is out, the roll lies on the floor of the chest (never touched). That the roll lies under the money is a rule of the game.
 * 3. "The feast table" (`festtafel`, field `feastTable`, 2 Chronicles 35,17; 2 Kings 23,21-23): long tables seen from above with round places; every place gets one kind of food, and in every row and every column each
 *    kind may stand only once (a picture sudoku without time). The foods, the grid and the rule are rules of the game.
 * All places are percent of the picture (x of the width, y of the height); a width is percent of the width of the picture. The arithmetic has no clock and no dice.
 */

export interface Pt {
  x: number
  y: number
}
/** A box in percent of the picture: `x`, `y` the top left corner, `w` the width (percent of the width), `h` the height (percent of the height). */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The width of a game field on a phone (pixels): the fields are at most 330 pixels wide. */
export const JOSIA_FIELD_PX = 330
/** The smallest finger target (pixels). */
export const JOSIA_TOUCH = 44
const pxW = (w: number) => (w / 100) * JOSIA_FIELD_PX
const pxH = (h: number, ratio: number) => (h / 100) * (JOSIA_FIELD_PX / ratio)
const boxInside = (b: Box): boolean => b.x >= -0.01 && b.y >= -0.01 && b.x + b.w <= 100.01 && b.y + b.h <= 100.01
const boxesMeet = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
/** The game takes at most this long for one round when the child plays calmly (milliseconds). */
export const JOSIA_ROUND_MAX_MS = 90000

// ================================================================ 1. layer by layer (`mauerwerk`)

export interface WallRound {
  hint: string
  /** The width of the wall in units (6 or 8). */
  width: number
  /** The rows from the bottom to the top: the lengths of the pieces of a finished row (left to right), or `'gap'` (exactly one). */
  rows: (number[] | 'gap')[]
  /** The pieces in the pile of the gap (lengths 1, 2, 3); their sum is the width. */
  pile: number[]
  /** The opening in the wall (percent of the picture, the top left corner). */
  box: Box
}
/**
 * The game "Layer by layer" (`mauerwerk`): the side wall of the house of the LORD (3:2, `backgrounds[round]`, 1500 x 1000) with an opening of 6 x 3 or 8 x 5 units (one unit 125 x 120 pixels of the picture). The code lays
 * the finished rows from `pieces` (`stein-1a` ... `stein-3b`: 250 / 500 / 750 x 240, two views of every length, in turn) and the gap row shows `hollow` (1500 x 240); `crack` (70 x 300) lies over a joint
 * that breaks the rule; the mason (`mason`, 360 x 520) stands at `masonAt` (the middle of his feet and his width, percent of the picture).
 */
export interface WallworkGame {
  backgrounds: string[]
  ratio?: number
  hollow: string
  pieces: Record<1 | 2 | 3, string[]>
  crack: string
  mason: string
  masonRatio: number
  masonAt: { x: number; y: number; w: number }
  rounds: WallRound[]
}

/** The joints of a row of pieces: the places where one piece ends and the next begins (the end of the wall is not a joint). */
export function wallJoints(row: readonly number[]): number[] {
  const out: number[] = []
  let at = 0
  row.forEach((p, i) => {
    at += p
    if (i < row.length - 1) out.push(at)
  })
  return out
}
export const wallGapIndex = (round: WallRound): number => round.rows.findIndex((r) => r === 'gap')
/** The places where a joint of the gap row would lie exactly above or below a joint of the row next to it (the places that are forbidden). */
export function wallForbidden(round: WallRound): Set<number> {
  const g = wallGapIndex(round)
  const out = new Set<number>()
  for (const k of [g - 1, g + 1]) {
    const row = round.rows[k]
    if (Array.isArray(row)) for (const j of wallJoints(row)) out.add(j)
  }
  return out
}
export const wallLength = (laid: readonly number[]): number => laid.reduce((a, b) => a + b, 0)
/** The pieces of the pile that are not laid yet (a list of lengths, in the order of the pile). */
export function wallLeft(round: WallRound, laid: readonly number[]): number[] {
  const left = [...round.pile]
  for (const p of laid) {
    const i = left.indexOf(p)
    if (i >= 0) left.splice(i, 1)
  }
  return left
}
/** May a piece of length `piece` be laid next (it is in the pile, it fits, and it does not end on a forbidden joint)? */
export function wallCanLay(round: WallRound, laid: readonly number[], piece: number): boolean {
  if (!wallLeft(round, laid).includes(piece)) return false
  const end = wallLength(laid) + piece
  if (end > round.width) return false
  return end === round.width || !wallForbidden(round).has(end)
}
/** The laid pieces after laying `piece`, or null when that is not allowed. */
export const wallLay = (round: WallRound, laid: readonly number[], piece: number): number[] | null => (wallCanLay(round, laid, piece) ? [...laid, piece] : null)
/** The place where a piece of length `piece` would end (percent of the width of the wall is `end / width`), for the crack. */
export const wallEnd = (laid: readonly number[], piece: number): number => wallLength(laid) + piece
export const wallUndo = (laid: readonly number[]): number[] => laid.slice(0, -1)
export const wallDone = (round: WallRound, laid: readonly number[]): boolean => wallLength(laid) === round.width
/** No piece of the pile can be laid next, and the gap is not closed. */
export function wallStuck(round: WallRound, laid: readonly number[]): boolean {
  if (wallDone(round, laid)) return false
  return !wallLeft(round, laid).some((p) => wallCanLay(round, laid, p))
}
/** All ways to close the gap (lists of lengths, no list twice). */
export function wallSolutions(round: WallRound): number[][] {
  const out: number[][] = []
  const go = (laid: number[]) => {
    if (wallDone(round, laid)) {
      out.push(laid)
      return
    }
    for (const p of [...new Set(wallLeft(round, laid))]) {
      const next = wallLay(round, laid, p)
      if (next) go(next)
    }
  }
  go([])
  return out
}
const wallSolvable = (round: WallRound, laid: readonly number[]): boolean => {
  if (wallDone(round, laid)) return true
  for (const p of [...new Set(wallLeft(round, laid))]) {
    const next = wallLay(round, laid, p)
    if (next && wallSolvable(round, next)) return true
  }
  return false
}
/** What "Help me" shows: a length that is allowed next and leads to a solution (null when no solution can be reached any more: then "One piece back" shines). */
export function wallHint(round: WallRound, laid: readonly number[]): number | null {
  if (wallDone(round, laid)) return null
  for (const p of [...new Set(wallLeft(round, laid))]) {
    const next = wallLay(round, laid, p)
    if (next && wallSolvable(round, next)) return p
  }
  return null
}
/** The ways of laying pieces that are accepted but from which no solution can be reached (the wrong turns: every such laid list counts once, round 2: 3, 3 + 2 and 2 + 3). */
export function wallBlindWays(round: WallRound): number {
  let n = 0
  const go = (laid: number[]) => {
    for (const p of [...new Set(wallLeft(round, laid))]) {
      const next = wallLay(round, laid, p)
      if (!next) continue
      if (!wallSolvable(round, next)) n++
      go(next)
    }
  }
  go([])
  return n
}
/** How many units of the gap are still free. */
export const wallFree = (round: WallRound, laid: readonly number[]): number => round.width - wallLength(laid)

/** The size of one unit of the opening on a phone, in pixels (width, height). */
const wallUnit = (round: WallRound, ratio: number): [number, number] => [pxW(round.box.w / round.width), pxH(round.box.h / round.rows.length, ratio)]
/** A piece in the pile of the gap is this many pixels wide per unit and this high (a finger target of at least 44 pixels). */
export const WALL_PILE_UNIT_PX = 48
export const WALL_PILE_HEIGHT_PX = 46

/** The problems of the data of `mauerwerk` (an empty list is good). */
export function wallworkProblems(game: WallworkGame): string[] {
  const out: string[] = []
  const ratio = game.ratio ?? 1.5
  if (game.backgrounds.length !== 2 || game.backgrounds.some((b) => !b)) out.push('two pictures of the wall are needed')
  if (!game.hollow) out.push('no picture of the hollow')
  if (!game.crack) out.push('no picture of the crack')
  if (!game.mason) out.push('no picture of the mason')
  if (!(game.masonRatio > 0.3 && game.masonRatio < 2)) out.push('the ratio of the mason is not sensible')
  for (const k of [1, 2, 3] as const) if ((game.pieces[k]?.length ?? 0) < 2 || game.pieces[k]!.some((p) => !p)) out.push(`two pictures of the piece of length ${k} are needed`)
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ width: 6, rows: 3, pile: 3, blind: 0 }, { width: 8, rows: 5, pile: 4, blind: 3 }]
  const mason: Box = { x: game.masonAt.x - game.masonAt.w / 2, y: game.masonAt.y - (game.masonAt.w * ratio) / game.masonRatio, w: game.masonAt.w, h: (game.masonAt.w * ratio) / game.masonRatio }
  if (pxW(game.masonAt.w) < 40) out.push('the mason is narrower than 40 pixels on a phone')
  if (!boxInside(mason)) out.push('the mason lies outside the picture')
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && r.width !== w.width) out.push(`round ${n} needs a wall ${w.width} units wide`)
    if (w && r.rows.length !== w.rows) out.push(`round ${n} needs ${w.rows} rows`)
    if (r.rows.filter((x) => x === 'gap').length !== 1) out.push(`round ${n} needs exactly one gap`)
    const fixed = r.rows.map((x) => (Array.isArray(x) ? x : null))
    fixed.forEach((row, k) => {
      if (row && wallLength(row) !== r.width) out.push(`round ${n}: row ${k + 1} is not as wide as the wall`)
      if (row && row.some((p) => ![1, 2, 3].includes(p))) out.push(`round ${n}: row ${k + 1} has a piece that is not 1, 2 or 3 wide`)
      const up = fixed[k + 1]
      if (row && up) {
        const a = new Set(wallJoints(row))
        if (wallJoints(up).some((j) => a.has(j))) out.push(`round ${n}: rows ${k + 1} and ${k + 2} have a joint above a joint`)
      }
    })
    if (wallLength(r.pile) !== r.width) out.push(`round ${n}: the pile is not as wide as the wall`)
    if (r.pile.some((p) => ![1, 2, 3].includes(p))) out.push(`round ${n}: a piece of the pile is not 1, 2 or 3 wide`)
    if (w && r.pile.length !== w.pile) out.push(`round ${n} needs ${w.pile} pieces`)
    const sols = wallSolutions(r)
    if (sols.length !== 1) out.push(`round ${n}: ${sols.length} ways to close the gap (exactly one wanted)`)
    const sol = sols[0]
    if (sol) {
      // the solution does not break the rule
      let laid: number[] = []
      for (const p of sol) {
        const next = wallLay(r, laid, p)
        if (!next) out.push(`round ${n}: the solution breaks the rule`)
        else laid = next
      }
      if (!wallDone(r, laid)) out.push(`round ${n}: the solution does not close the gap`)
    }
    if (w && wallBlindWays(r) !== w.blind) out.push(`round ${n}: ${wallBlindWays(r)} wrong turns, ${w.blind} wanted`)
    if (wallHint(r, []) === null) out.push(`round ${n}: the help finds nothing at the start`)
    // "One piece back" restores the state
    const first = wallHint(r, [])
    if (first !== null) {
      const one = wallLay(r, [], first)
      if (!one || JSON.stringify(wallUndo(one)) !== '[]') out.push(`round ${n}: "one piece back" does not restore the state`)
    }
    // the opening
    if (!boxInside(r.box)) out.push(`round ${n}: the opening lies outside the picture`)
    const [uw, uh] = wallUnit(r, ratio)
    if (r.box.w <= 0 || r.box.h <= 0) out.push(`round ${n}: the opening has no size`)
    if (pxW(r.box.w) < JOSIA_TOUCH || pxH(r.box.h, ratio) < JOSIA_TOUCH) out.push(`round ${n}: the opening is smaller than 44 pixels on a phone`)
    if (Math.abs(uw / uh - 125 / 120) > 0.2) out.push(`round ${n}: a unit of the opening is ${uw.toFixed(0)} x ${uh.toFixed(0)} pixels, not about 125 : 120`)
    if (boxesMeet(mason, r.box)) out.push(`round ${n}: the mason stands in the opening`)
    // the pile: a piece of one unit is at least 44 pixels wide
    if (WALL_PILE_UNIT_PX < JOSIA_TOUCH || WALL_PILE_HEIGHT_PX < JOSIA_TOUCH) out.push('a piece in the pile is smaller than 44 pixels')
    if (r.pile.length * 8000 > JOSIA_ROUND_MAX_MS) out.push(`round ${n}: lasts too long`)
  })
  return out
}

// ================================================================ 2. take the money out (`herausnehmen`)

export type MoneyDir = 'L' | 'R' | 'U' | 'D'
/** A thing in the chest: its top left field, its width in fields (a bag is 1, a flat basket 2; every thing is one field high), and the direction it goes out. */
export interface MoneyItem {
  kind: 'bag' | 'basket'
  x: number
  y: number
  w: 1 | 2
  dir: MoneyDir
}
export interface MoneyRound {
  hint: string
  cols: number
  rows: number
  items: MoneyItem[]
  /** The left field of the roll (it is two fields wide), covered by things at the start. */
  scroll: Pt
}
/**
 * The game "Take the money out" (`herausnehmen`): the chamber seen from above (`background`, 3:2, shown in a field of the shape `ratio` (1 = square) with the picture cropped at the sides) and the open chest
 * (`chest`, 1200 x 1200) at `chestBox`; the floor of the chest with its fields lies at `grid` (percent of the field). The things are bags (`bags`, 240 x 240, two views in turn) and flat baskets (`basket`, 480 x 240),
 * each with a loop (`loop`, 120 x 120, pointing right; the code turns it); under them lies the roll (`scroll`, 480 x 220); `box` (400 x 300) is the box of the keepers at the edge.
 */
export interface MoneyOutGame {
  background: string
  ratio: number
  chest: string
  chestBox: Box
  grid: Box
  bags: string[]
  basket: string
  loop: string
  scroll: string
  box: string
  rounds: MoneyRound[]
}

/** The fields a thing covers. */
export const moneyCells = (it: MoneyItem): Pt[] => Array.from({ length: it.w }, (_, k) => ({ x: it.x + k, y: it.y }))
/** The fields between a thing and the edge of the chest in the direction it goes out. */
export function moneyPath(round: Pick<MoneyRound, 'cols' | 'rows'>, it: MoneyItem): Pt[] {
  const out: Pt[] = []
  if (it.dir === 'L') for (let c = 0; c < it.x; c++) out.push({ x: c, y: it.y })
  if (it.dir === 'R') for (let c = it.x + it.w; c < round.cols; c++) out.push({ x: c, y: it.y })
  if (it.dir === 'U') for (const f of moneyCells(it)) for (let r = 0; r < it.y; r++) out.push({ x: f.x, y: r })
  if (it.dir === 'D') for (const f of moneyCells(it)) for (let r = it.y + 1; r < round.rows; r++) out.push({ x: f.x, y: r })
  return out
}
const cellKey = (p: Pt): string => `${p.x},${p.y}`
function occupied(round: MoneyRound, gone: ReadonlySet<number>, except = -1): Set<string> {
  const out = new Set<string>()
  round.items.forEach((it, j) => {
    if (j !== except && !gone.has(j)) for (const c of moneyCells(it)) out.add(cellKey(c))
  })
  return out
}
/** Is thing `i` free, so that it can go out (nothing lies between it and the edge of the chest)? */
export function moneyFree(round: MoneyRound, gone: ReadonlySet<number>, i: number): boolean {
  if (gone.has(i)) return false
  const occ = occupied(round, gone, i)
  return !moneyPath(round, round.items[i]!).some((c) => occ.has(cellKey(c)))
}
/** The things that go out after a tap on `i`, or null when it is not free. */
export const moneyPull = (round: MoneyRound, gone: ReadonlySet<number>, i: number): Set<number> | null => (moneyFree(round, gone, i) ? new Set([...gone, i]) : null)
/** All the things that are free now. */
export const moneyFreeNow = (round: MoneyRound, gone: ReadonlySet<number>): number[] => round.items.map((_, i) => i).filter((i) => moneyFree(round, gone, i))
/** The waves: everything that is free goes, then everything that became free, and so on (for the test and the help). */
export function moneyWaves(round: MoneyRound): number[][] {
  const waves: number[][] = []
  let gone = new Set<number>()
  while (gone.size < round.items.length) {
    const now = moneyFreeNow(round, gone)
    if (now.length === 0) break
    waves.push(now)
    gone = new Set([...gone, ...now])
  }
  return waves
}
/** What "Help me" shows: the free thing that has the most things waiting behind it (the first one on a tie), or null when the round is over. */
export function moneyHint(round: MoneyRound, gone: ReadonlySet<number>): number | null {
  const free = moneyFreeNow(round, gone)
  if (free.length === 0) return null
  let best = free[0]!
  let bestN = -1
  for (const i of free) {
    const cells = new Set(moneyCells(round.items[i]!).map(cellKey))
    let n = 0
    round.items.forEach((it, j) => {
      if (j === i || gone.has(j) || free.includes(j)) return
      if (moneyPath(round, it).some((c) => cells.has(cellKey(c)))) n++
    })
    if (n > bestN) {
      bestN = n
      best = i
    }
  }
  return best
}
/** Are both fields of the roll free of things (the roll can be seen)? */
export function moneyScrollVisible(round: MoneyRound, gone: ReadonlySet<number>): boolean {
  const occ = occupied(round, gone)
  return !occ.has(cellKey(round.scroll)) && !occ.has(cellKey({ x: round.scroll.x + 1, y: round.scroll.y }))
}
/** The direction a thing goes out as a number of quarter turns of the loop (the picture points right). */
export const moneyTurn = (dir: MoneyDir): number => ({ R: 0, D: 90, L: 180, U: 270 })[dir]
/** The place of a field (its top left corner and size) in percent of the field of the game. */
export function moneyCell(game: Pick<MoneyOutGame, 'grid'>, round: Pick<MoneyRound, 'cols' | 'rows'>, x: number, y: number): Box {
  const w = game.grid.w / round.cols
  const h = game.grid.h / round.rows
  return { x: game.grid.x + x * w, y: game.grid.y + y * h, w, h }
}

/** The problems of the data of `herausnehmen` (an empty list is good). */
export function moneyOutProblems(game: MoneyOutGame): string[] {
  const out: string[] = []
  if (!game.background) out.push('no picture of the chamber')
  for (const [k, v] of Object.entries({ chest: game.chest, basket: game.basket, loop: game.loop, scroll: game.scroll, box: game.box })) if (!v) out.push(`no picture: ${k}`)
  if (game.bags.length < 2 || game.bags.some((b) => !b)) out.push('two pictures of the bag are needed')
  if (!(game.ratio >= 0.6 && game.ratio <= 1.6)) out.push('the shape of the field is not sensible')
  if (!boxInside(game.chestBox)) out.push('the chest lies outside the picture')
  if (!boxInside(game.grid)) out.push('the floor of the chest lies outside the picture')
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ cols: 4, rows: 4, items: 11, baskets: 0, minWaves: 3 }, { cols: 5, rows: 5, items: 16, baskets: 2, minWaves: 4 }]
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && (r.cols !== w.cols || r.rows !== w.rows)) out.push(`round ${n} needs a chest of ${w.cols} x ${w.rows} fields`)
    if (w && r.items.length !== w.items) out.push(`round ${n} needs ${w.items} things`)
    if (w && r.items.filter((it) => it.kind === 'basket').length !== w.baskets) out.push(`round ${n} needs ${w.baskets} baskets`)
    const seen = new Set<string>()
    r.items.forEach((it, k) => {
      if ((it.kind === 'bag') !== (it.w === 1)) out.push(`round ${n}: thing ${k + 1}: a bag is one field wide, a basket two`)
      if (![1, 2].includes(it.w)) out.push(`round ${n}: thing ${k + 1} is wider than two fields`)
      for (const c of moneyCells(it)) {
        if (c.x < 0 || c.y < 0 || c.x >= r.cols || c.y >= r.rows) out.push(`round ${n}: thing ${k + 1} lies outside the chest`)
        if (seen.has(cellKey(c))) out.push(`round ${n}: two things share the field ${cellKey(c)}`)
        seen.add(cellKey(c))
      }
      if (!['L', 'R', 'U', 'D'].includes(it.dir)) out.push(`round ${n}: thing ${k + 1} has no direction`)
    })
    // the roll
    const sc = [r.scroll, { x: r.scroll.x + 1, y: r.scroll.y }]
    for (const c of sc) if (c.x < 0 || c.y < 0 || c.x >= r.cols || c.y >= r.rows) out.push(`round ${n}: the roll lies outside the chest`)
    if (!moneyScrollVisible(r, new Set(r.items.map((_, k) => k)))) out.push(`round ${n}: the roll is covered although everything is out`)
    if (moneyScrollVisible(r, new Set())) out.push(`round ${n}: the roll is not covered at the start`)
    // solvable, in waves
    const waves = moneyWaves(r)
    if (waves.flat().length !== r.items.length) out.push(`round ${n} cannot be solved: ${r.items.length - waves.flat().length} things stay`)
    if ((waves[0]?.length ?? 0) < 2) out.push(`round ${n}: fewer than two things are free at the start`)
    if (w && waves.length < w.minWaves) out.push(`round ${n}: ${waves.length} waves, at least ${w.minWaves} wanted`)
    // the roll shows only after the last cover has gone: not in the first wave
    if (waves[0] && moneyScrollVisible(r, new Set(waves[0]))) out.push(`round ${n}: the roll shows after the first wave`)
    // the help finds a free thing in every state and empties the chest
    let gone = new Set<number>()
    for (let k = 0; k < 40 && gone.size < r.items.length; k++) {
      const h = moneyHint(r, gone)
      if (h === null || !moneyFree(r, gone, h)) {
        out.push(`round ${n}: the help finds no free thing`)
        break
      }
      gone = new Set([...gone, h])
    }
    if (gone.size < r.items.length) out.push(`round ${n}: the help does not empty the chest`)
    // finger targets on a phone
    const cell = moneyCell(game, r, 0, 0)
    if (pxW(cell.w) < JOSIA_TOUCH || pxH(cell.h, game.ratio) < JOSIA_TOUCH) out.push(`round ${n}: a field is smaller than 44 x 44 pixels on a phone (${pxW(cell.w).toFixed(0)} x ${pxH(cell.h, game.ratio).toFixed(0)})`)
    if (r.items.length * 5000 > JOSIA_ROUND_MAX_MS) out.push(`round ${n}: lasts too long`)
  })
  return out
}

// ================================================================ 3. the feast table (`festtafel`)

export interface FeastFood {
  id: number
  image: string
  label: string
}
/** The things on the table: `givens` has `size` rows of `size` numbers, 0 = empty, 1 to `size` = the kind of food (fixed). */
export interface FeastRound {
  hint: string
  size: number
  givens: number[][]
}
/**
 * The game "The feast table" (`festtafel`): the court in the evening (`background`, 3:2, shown in a field of the shape `ratio` with the picture cropped at the sides), the cloth (`cloth`, 1200 x 1200) at `clothBox`
 * with the places on `grid`; a place is a plate (`place`, 220 x 220; `placeFixed` with a double rim), the foods are `foods` (bread, olives, jug, herbs, 220 x 220); the four lamps (`lamps`: `off` and `on`,
 * 160 x 300, at `spots`, `w` the width) light up when the table is laid.
 */
export interface FeastTableGame {
  background: string
  ratio: number
  cloth: string
  clothBox: Box
  grid: Box
  place: string
  placeFixed: string
  foods: FeastFood[]
  lamps: { off: string; on: string; w: number; spots: Pt[] }
  rounds: FeastRound[]
}
export type FeastGrid = number[][]
export type FeastClash = 'row' | 'col'

export const feastStart = (round: FeastRound): FeastGrid => round.givens.map((r) => [...r])
/** Does `food` clash at (r, c) with a thing that stands in its row or its column? (`null`: it fits.) The place itself is not looked at. */
export function feastConflict(grid: FeastGrid, r: number, c: number, food: number): FeastClash | null {
  if (grid[r]!.some((v, k) => k !== c && v === food)) return 'row'
  if (grid.some((row, k) => k !== r && row[c] === food)) return 'col'
  return null
}
/** The kinds that fit at an empty place (by the rule of row and column only). */
export function feastCandidates(grid: FeastGrid, r: number, c: number): number[] {
  const size = grid.length
  const out: number[] = []
  for (let f = 1; f <= size; f++) if (!feastConflict(grid, r, c, f)) out.push(f)
  return out
}
/** The grid after putting `food` at (r, c), or null when the rule forbids it. */
export function feastPut(grid: FeastGrid, r: number, c: number, food: number): FeastGrid | null {
  if (feastConflict(grid, r, c, food)) return null
  return grid.map((row, i) => (i === r ? row.map((v, k) => (k === c ? food : v)) : [...row]))
}
export const feastClear = (grid: FeastGrid, r: number, c: number): FeastGrid => grid.map((row, i) => (i === r ? row.map((v, k) => (k === c ? 0 : v)) : [...row]))
export const feastFilled = (grid: FeastGrid): boolean => grid.every((row) => row.every((v) => v > 0))
/** All solutions of a round, at most `limit` (2 is enough to see that there is exactly one). */
export function feastSolve(round: FeastRound, limit = 2): FeastGrid[] {
  const out: FeastGrid[] = []
  const go = (grid: FeastGrid) => {
    if (out.length >= limit) return
    let best: { r: number; c: number; cand: number[] } | null = null
    for (let r = 0; r < grid.length; r++)
      for (let c = 0; c < grid.length; c++)
        if (grid[r]![c] === 0) {
          const cand = feastCandidates(grid, r, c)
          if (!best || cand.length < best.cand.length) best = { r, c, cand }
        }
    if (!best) {
      out.push(grid)
      return
    }
    for (const f of best.cand) go(feastPut(grid, best.r, best.c, f)!)
  }
  go(feastStart(round))
  return out
}
/** The places with exactly one possible kind (a single-place conclusion): the only thing that fits there. */
export function feastSingles(grid: FeastGrid): { r: number; c: number; food: number }[] {
  const out: { r: number; c: number; food: number }[] = []
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid.length; c++)
      if (grid[r]![c] === 0) {
        const cand = feastCandidates(grid, r, c)
        if (cand.length === 1) out.push({ r, c, food: cand[0]! })
      }
  return out
}
/** Is there an empty place where nothing fits any more (an earlier, allowed move was not the right one)? */
export function feastDead(grid: FeastGrid): boolean {
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid.length; c++) if (grid[r]![c] === 0 && feastCandidates(grid, r, c).length === 0) return true
  return false
}
/** Does every thing on the table stand where the solution has it? */
export const feastRight = (grid: FeastGrid, solution: FeastGrid): boolean => grid.every((row, r) => row.every((v, c) => v === 0 || v === solution[r]![c]))
/** What "Help me" shows: a place with only one possibility and the food that belongs there; null when nothing is right any more (then "Undo" shines) or when the table is laid. */
export function feastHint(grid: FeastGrid, solution: FeastGrid): { r: number; c: number; food: number } | null {
  if (!feastRight(grid, solution)) return null
  const s = feastSingles(grid).filter((x) => solution[x.r]![x.c] === x.food)
  return s[0] ?? null
}
/** The place of a cell of the table (its top left corner and size) in percent of the field of the game. */
export function feastCell(game: Pick<FeastTableGame, 'grid'>, size: number, r: number, c: number): Box {
  const w = game.grid.w / size
  const h = game.grid.h / size
  return { x: game.grid.x + c * w, y: game.grid.y + r * h, w, h }
}

/** The problems of the data of `festtafel` (an empty list is good). */
export function feastTableProblems(game: FeastTableGame): string[] {
  const out: string[] = []
  if (!game.background) out.push('no picture of the court')
  for (const [k, v] of Object.entries({ cloth: game.cloth, place: game.place, placeFixed: game.placeFixed, lampOff: game.lamps?.off, lampOn: game.lamps?.on })) if (!v) out.push(`no picture: ${k}`)
  if (!(game.ratio >= 0.6 && game.ratio <= 1.6)) out.push('the shape of the field is not sensible')
  if (!boxInside(game.clothBox)) out.push('the cloth lies outside the picture')
  if (!boxInside(game.grid)) out.push('the places lie outside the picture')
  if (game.foods.length !== 4) out.push('four foods are needed')
  game.foods.forEach((f, i) => {
    if (f.id !== i + 1 || !f.image || !f.label) out.push(`food ${i + 1} needs its number, a picture and a name`)
  })
  if (new Set(game.foods.map((f) => f.image)).size !== game.foods.length) out.push('two foods have the same picture')
  if (game.lamps.spots.length !== 4) out.push('four lamps are needed')
  for (const [i, s] of game.lamps.spots.entries()) {
    const h = (game.lamps.w * game.ratio) / (160 / 300)
    if (!boxInside({ x: s.x, y: s.y, w: game.lamps.w, h })) out.push(`lamp ${i + 1} lies outside the picture`)
    if (boxesMeet({ x: s.x, y: s.y, w: game.lamps.w, h }, game.clothBox)) out.push(`lamp ${i + 1} stands on the cloth`)
  }
  if (game.rounds.length !== 2) out.push('there must be two rounds')
  const want = [{ size: 3, givens: 3, empty: 6 }, { size: 4, givens: 6, empty: 10 }]
  game.rounds.forEach((r, i) => {
    const n = i + 1
    const w = want[i]
    if (!r.hint) out.push(`round ${n} has no hint`)
    if (w && r.size !== w.size) out.push(`round ${n} needs a table of ${w.size} x ${w.size} places`)
    if (r.givens.length !== r.size || r.givens.some((row) => row.length !== r.size)) out.push(`round ${n}: the givens do not fit the table`)
    if (r.givens.flat().some((v) => !Number.isInteger(v) || v < 0 || v > r.size)) out.push(`round ${n}: a given is not a kind of food of this round`)
    const start = feastStart(r)
    // the fixed places do not break the rule
    for (let a = 0; a < r.size; a++)
      for (let b = 0; b < r.size; b++) {
        const v = start[a]?.[b] ?? 0
        if (v > 0 && feastConflict(start, a, b, v)) out.push(`round ${n}: the fixed place ${a + 1}, ${b + 1} breaks the rule`)
      }
    const empty = start.flat().filter((v) => v === 0).length
    if (w && empty !== w.empty) out.push(`round ${n} needs ${w.empty} empty places, has ${empty}`)
    if (w && r.size * r.size - empty !== w.givens) out.push(`round ${n} needs ${w.givens} fixed places`)
    if (feastFilled(start)) out.push(`round ${n} is laid at the start`)
    const sols = feastSolve(r)
    if (sols.length !== 1) out.push(`round ${n}: ${sols.length} solutions (exactly one wanted)`)
    // solvable by single-place conclusions only, so that the help never comes up empty
    let cur = start
    let steps = 0
    for (let k = 0; k < 40 && !feastFilled(cur); k++) {
      const s = feastSingles(cur)[0]
      if (!s) break
      cur = feastPut(cur, s.r, s.c, s.food)!
      steps++
    }
    if (!feastFilled(cur)) out.push(`round ${n} cannot be solved by single-place conclusions`)
    else if (w && steps !== w.empty) out.push(`round ${n}: ${steps} steps, ${w.empty} wanted`)
    if (sols[0] && !feastRight(start, sols[0])) out.push(`round ${n}: a fixed place is not in the solution`)
    if (sols[0] && feastHint(start, sols[0]) === null) out.push(`round ${n}: the help finds nothing at the start`)
    const cell = feastCell(game, r.size, 0, 0)
    if (pxW(cell.w) < JOSIA_TOUCH || pxH(cell.h, game.ratio) < JOSIA_TOUCH) out.push(`round ${n}: a place is smaller than 44 x 44 pixels on a phone`)
    if (r.size * r.size * 6000 > JOSIA_ROUND_MAX_MS * 2) out.push(`round ${n}: lasts too long`)
  })
  return out
}
