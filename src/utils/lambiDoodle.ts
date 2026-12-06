/**
 * What Lambi draws on an empty sheet (Anton 6.12.2026: "Lambi soll auch malen können", she paints something to start with so that the child can go on). Each motif
 * is a few strokes in a square from -1 to 1; the painting app lays them on the sheet with the pen and the colour that are chosen. Plain shapes a child can go on
 * with (colour in, add to). Nothing is sent anywhere; the choice only depends on a random number.
 */
export interface Pt {
  x: number
  y: number
}
export type DoodleId = 'sun' | 'flower' | 'heart' | 'star' | 'house' | 'tree' | 'fish' | 'rainbow'
export const DOODLE_IDS: readonly DoodleId[] = ['sun', 'flower', 'heart', 'star', 'house', 'tree', 'fish', 'rainbow']

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 32): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
  })
const circle = (cx: number, cy: number, r: number): Pt[] => arc(cx, cy, r, r, 0, Math.PI * 2)
const line = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y1 }]
const poly = (pts: [number, number][], closed = true): Pt[] => [...pts, ...(closed ? [pts[0]!] : [])].map(([x, y]) => ({ x, y }))

export const DOODLES: Record<DoodleId, Pt[][]> = {
  sun: [circle(0, 0, 0.42), ...Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return line(Math.cos(a) * 0.6, Math.sin(a) * 0.6, Math.cos(a) * 0.95, Math.sin(a) * 0.95)
  })],
  flower: [
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 2
      return circle(Math.cos(a) * 0.36, Math.sin(a) * 0.36 - 0.35, 0.2)
    }),
    circle(0, -0.35, 0.14),
    line(0, -0.05, 0, 0.95),
    arc(0.22, 0.55, 0.22, 0.1, Math.PI, Math.PI * 3, 18)
  ],
  heart: [
    Array.from({ length: 41 }, (_, i) => {
      const t = (i / 40) * Math.PI * 2
      return { x: (16 * Math.sin(t) ** 3) / 18, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18 + 0.03 }
    })
  ],
  star: [
    poly(Array.from({ length: 5 }, (_, i) => {
      const a = ((i * 2) / 5) * Math.PI * 2 - Math.PI / 2
      return [Math.cos(a) * 0.95, Math.sin(a) * 0.95 + 0.05] as [number, number]
    }))
  ],
  house: [
    poly([[-0.65, -0.05], [0.65, -0.05], [0.65, 0.85], [-0.65, 0.85]]),
    poly([[-0.8, -0.05], [0, -0.85], [0.8, -0.05]]),
    poly([[-0.15, 0.85], [-0.15, 0.35], [0.2, 0.35], [0.2, 0.85]], false)
  ],
  tree: [
    poly([[-0.14, 0.95], [-0.14, 0.25], [0.14, 0.25], [0.14, 0.95]], false),
    arc(0, -0.3, 0.62, 0.6, 0, Math.PI * 2, 40)
  ],
  fish: [
    arc(-0.1, 0, 0.7, 0.42, 0, Math.PI * 2, 36),
    poly([[0.55, 0], [0.98, -0.38], [0.98, 0.38]]),
    circle(-0.45, -0.08, 0.06)
  ],
  rainbow: [0.95, 0.72, 0.5].map((r) => arc(0, 0.5, r, r, Math.PI, Math.PI * 2, 30))
}

/** The points of a stroke with a point at least every `step` (so that the pen draws a smooth line, and slowly enough to be seen). */
export function densify(points: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = []
  points.forEach((p, i) => {
    const q = points[i - 1]
    if (!q) return void out.push(p)
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / step))
    for (let k = 1; k <= n; k++) out.push({ x: q.x + ((p.x - q.x) * k) / n, y: q.y + ((p.y - q.y) * k) / n })
  })
  return out
}

/** The strokes of a motif in sheet pixels: centred at (cx, cy), `half` pixels from the middle to the edge. */
export function doodleStrokes(id: DoodleId, cx: number, cy: number, half: number, step: number): Pt[][] {
  return DOODLES[id].map((s) => densify(s.map((p) => ({ x: cx + p.x * half, y: cy + p.y * half })), step))
}

/** A motif, and where it goes: the middle of the one of a few places that has the least on it (`busy` says how much is painted around a point, 0 to 1). */
export function pickDoodle(w: number, h: number, busy: (x: number, y: number, half: number) => number, rand: () => number = Math.random): { id: DoodleId; cx: number; cy: number; half: number } {
  const half = Math.min(w, h) * 0.17
  const id = DOODLE_IDS[Math.floor(rand() * DOODLE_IDS.length)]!
  let best = { cx: w / 2, cy: h / 2, score: Infinity }
  for (let i = 0; i < 12; i++) {
    const cx = half * 1.2 + rand() * Math.max(1, w - half * 2.4)
    const cy = half * 1.2 + rand() * Math.max(1, h - half * 2.4)
    const score = busy(cx, cy, half) + rand() * 0.05
    if (score < best.score) best = { cx, cy, score }
  }
  return { id, cx: best.cx, cy: best.cy, half }
}
