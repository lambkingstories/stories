/**
 * "Lambi paints a field" (Anton 6.12.2026): on the painting sheet she fills one field of the line art that is still empty, in the colour the child has
 * chosen; the child goes on from there. This part chooses the field (pure, so it can be tested): not a tiny one (it would not be seen), not a big
 * one (the sky, the meadow, the whole background are the child's; in the browser test of 6.12.2026 a red sky looked rough), and one that has no paint in it yet.
 */
export interface FieldChoice {
  label: number
  /** A point inside the field, in pixels of the map. */
  x: number
  y: number
  /** How many pixels of the map the field has. */
  size: number
}

/** The smallest and the biggest field she takes, as a share of the picture. */
export const FIELD_MIN_SHARE = 0.003
export const FIELD_MAX_SHARE = 0.04

/**
 * `labels`: 0 on outlines, else the number of the field (w x h). `painted(i)`: there is paint at pixel `i` of the map.
 * Returns the fields she could paint (none or little paint in them, a middle size), the biggest first.
 */
export function emptyFields(labels: Int32Array, w: number, h: number, painted: (i: number) => boolean): FieldChoice[] {
  const size = new Map<number, number>()
  const paint = new Map<number, number>()
  for (let i = 0; i < labels.length; i++) {
    const l = labels[i]!
    if (!l) continue
    size.set(l, (size.get(l) ?? 0) + 1)
    if (painted(i)) paint.set(l, (paint.get(l) ?? 0) + 1)
  }
  const total = w * h
  const good = [...size.entries()].filter(([l, n]) => n >= total * FIELD_MIN_SHARE && n <= total * FIELD_MAX_SHARE && (paint.get(l) ?? 0) <= n * 0.05)
  if (!good.length) return []
  // a point inside each field: the pixel in the middle of its pixels (in reading order), which always belongs to the field
  const want = new Map(good.map(([l, n]) => [l, Math.floor(n / 2)]))
  const seen = new Map<number, number>()
  const point = new Map<number, number>()
  for (let i = 0; i < labels.length && point.size < want.size; i++) {
    const l = labels[i]!
    const k = want.get(l)
    if (k === undefined || point.has(l)) continue
    const n = seen.get(l) ?? 0
    if (n === k) point.set(l, i)
    else seen.set(l, n + 1)
  }
  return good
    .map(([label, n]) => ({ label, size: n, x: (point.get(label) ?? 0) % w, y: Math.floor((point.get(label) ?? 0) / w) }))
    .sort((a, b) => b.size - a.size)
}

/** The field she paints: one of the six biggest that fit (so it is not always the same kind of field). */
export function pickField(fields: readonly FieldChoice[], rand: () => number = Math.random): FieldChoice | null {
  if (!fields.length) return null
  const top = fields.slice(0, 6)
  return top[Math.min(top.length - 1, Math.floor(rand() * top.length))]!
}
