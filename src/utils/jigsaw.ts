/**
 * The cutting of a picture into puzzle pieces (Anton 8.12.2026: "das Programm soll aus dem jeweiligen Bild sichtbar ein Puzzle generieren"). Nothing is
 * painted here: the picture itself is cut, every piece is an outline (an SVG path in the coordinates of the picture) with knobs and holes that fit
 * the pieces next to it. The same seed gives the same cut.
 */

export interface JigsawPiece {
  id: number
  col: number
  row: number
  /** The outline, in the coordinates of the picture. */
  path: string
  /** The box around the piece with its knobs: the cell, grown by the same margin on all sides (so its middle is the middle of the cell). */
  box: { x: number; y: number; w: number; h: number }
  /** The middle of the piece where it belongs. */
  cx: number
  cy: number
}

export interface Jigsaw {
  cols: number
  rows: number
  width: number
  height: number
  cellW: number
  cellH: number
  pieces: JigsawPiece[]
}

/** How far a knob stands out, as a part of the shorter side of a cell (three times this). */
const TAB = 0.085
/** The margin of the box of a piece (a part of the shorter side of a cell): a knob and a little air. */
export const PIECE_MARGIN = TAB * 3 + 0.03

/** A small random generator with a seed (mulberry32): the same seed, the same puzzle. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Columns and rows for about `count` pieces of a picture of this shape, so that the pieces are nearly square. */
export function gridFor(count: number, width: number, height: number): { cols: number; rows: number } {
  const aspect = width > 0 && height > 0 ? width / height : 1
  let best = { cols: 1, rows: Math.max(1, count) }
  let bestScore = Infinity
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.max(1, Math.round(count / cols))
    // how far the pieces are from square, and how far the number is from the wish
    const cell = aspect / cols / (1 / rows)
    const score = Math.abs(Math.log(cell)) + Math.abs(cols * rows - count) / count
    if (score < bestScore) {
      bestScore = score
      best = { cols, rows }
    }
  }
  return best
}

type P = [number, number]
const n = (v: number) => Math.round(v * 100) / 100

/**
 * The ten points of one edge with a knob, from `a` to `b`. `side` is +1 or -1: to which side of the line the knob stands out (seen from a to b, +1 is
 * to the right hand). `size` is the measure of the knob. `j` are five small random shifts that make every knob a little different.
 */
function knobPoints(a: P, b: P, side: number, size: number, j: number[]): P[] {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  // along the line, and across it (to the right hand)
  const ux = dx / len
  const uy = dy / len
  const vx = -uy * side
  const vy = ux * side
  const t = TAB
  const [ja, jb, jc, jd, je] = j as [number, number, number, number, number]
  const at = (l: number, w: number): P => [a[0] + ux * l * len + vx * w * size, a[1] + uy * l * len + vy * w * size]
  // (the knob keeps its size when the cell is not square: along the line it is measured in `size` too)
  const k = size / len
  const m = 0.5 + jb
  return [
    at(0, 0),
    at(0.2, ja),
    at(m + jd * k, -t + jc),
    at(m - t * k, t + jc),
    at(m - 2 * t * k - jd * k, 3 * t + jc),
    at(m + 2 * t * k - jd * k, 3 * t + jc),
    at(m + t * k, t + jc),
    at(m + jd * k, -t + jc),
    at(0.8, je),
    at(1, 0)
  ]
}

const curves = (p: P[]): string =>
  `C${n(p[1]![0])} ${n(p[1]![1])} ${n(p[2]![0])} ${n(p[2]![1])} ${n(p[3]![0])} ${n(p[3]![1])}` +
  `C${n(p[4]![0])} ${n(p[4]![1])} ${n(p[5]![0])} ${n(p[5]![1])} ${n(p[6]![0])} ${n(p[6]![1])}` +
  `C${n(p[7]![0])} ${n(p[7]![1])} ${n(p[8]![0])} ${n(p[8]![1])} ${n(p[9]![0])} ${n(p[9]![1])}`

/** Cuts a picture of `width` x `height` into `cols` x `rows` pieces. */
export function makeJigsaw(cols: number, rows: number, width: number, height: number, seed = 1): Jigsaw {
  const rnd = seeded(seed)
  const cellW = width / cols
  const cellH = height / rows
  const size = Math.min(cellW, cellH)
  const jitter = () => [(rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.06]

  // the inner edges, each one cut once: across (below the cell c,r; from left to right) and down (right of the cell c,r; from top to bottom)
  const across: P[][][] = []
  const down: P[][][] = []
  for (let r = 0; r < rows; r++) {
    across.push([])
    down.push([])
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW
      const y0 = r * cellH
      across[r]!.push(r < rows - 1 ? knobPoints([x0, y0 + cellH], [x0 + cellW, y0 + cellH], rnd() < 0.5 ? 1 : -1, size, jitter()) : [])
      down[r]!.push(c < cols - 1 ? knobPoints([x0 + cellW, y0], [x0 + cellW, y0 + cellH], rnd() < 0.5 ? 1 : -1, size, jitter()) : [])
    }
  }

  const margin = PIECE_MARGIN * size
  const pieces: JigsawPiece[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW
      const y0 = r * cellH
      const x1 = x0 + cellW
      const y1 = y0 + cellH
      let d = `M${n(x0)} ${n(y0)}`
      // top (the edge below the cell above, the same way), right, bottom (backwards), left (backwards)
      d += r > 0 ? curves(across[r - 1]![c]!) : `L${n(x1)} ${n(y0)}`
      d += c < cols - 1 ? curves(down[r]![c]!) : `L${n(x1)} ${n(y1)}`
      d += r < rows - 1 ? curves([...across[r]![c]!].reverse()) : `L${n(x0)} ${n(y1)}`
      d += c > 0 ? curves([...down[r]![c - 1]!].reverse()) : `L${n(x0)} ${n(y0)}`
      d += 'Z'
      pieces.push({
        id: r * cols + c,
        col: c,
        row: r,
        path: d,
        box: { x: x0 - margin, y: y0 - margin, w: cellW + 2 * margin, h: cellH + 2 * margin },
        cx: x0 + cellW / 2,
        cy: y0 + cellH / 2
      })
    }
  }
  return { cols, rows, width, height, cellW, cellH, pieces }
}

/** A new order of a list (the pieces in the tray). */
export function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1))
    ;[out[i], out[k]] = [out[k]!, out[i]!]
  }
  return out
}

/**
 * Does a piece that was let go lie where it belongs? `cx`, `cy`: its middle (in the coordinates of the picture), `turn`: how it is turned (degrees).
 * It has to be upright and nearer than `near` (a part of the shorter side of a cell).
 */
export function fits(jig: Jigsaw, piece: JigsawPiece, cx: number, cy: number, turn: number, near = 0.36): boolean {
  if (((turn % 360) + 360) % 360 !== 0) return false
  return Math.hypot(cx - piece.cx, cy - piece.cy) <= near * Math.min(jig.cellW, jig.cellH)
}
