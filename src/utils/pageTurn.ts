/**
 * The way a page turns in the books and coloring books (Anton 5.12.2026, after a video of a reader): the old page slides over towards the other side and gets
 * narrower on the way, the new pages show behind its moving edge, a soft shade lies along that edge and the sheet is lifted a little. Pure arithmetic, in the
 * coordinates of the opened book (0 = its left edge, `W` = the width of one page).
 */
export type TurnDir = 1 | -1
/** From where to where a layer is to be seen. */
export type Span = readonly [number, number]

export interface TurnGeometry {
  /** The edge between the old and the new view. */
  edge: number
  /** Where the view that is left is still to be seen. */
  old: Span
  /** Where the view that comes is to be seen. */
  next: Span
  /** The sheet that moves: which view it is cut out of, how far that view is pushed and which part of it is the sheet. */
  sheet: { of: 'from' | 'to'; shift: number; span: Span }
  /** The shade next to the edge falls to the right (1) or to the left (-1) of it. */
  shade: TurnDir
  /** The sheet is a little larger in the middle of its way. */
  lift: number
}

export const LIFT = 0.055

/** How far the finger travels for a whole turn. */
export const turnDistance = (W: number, double: boolean) => Math.max(1, (double ? 2 : 1) * W)

export function turnGeometry(W: number, double: boolean, dir: TurnDir, progress: number): TurnGeometry {
  const p = Math.min(1, Math.max(0, progress))
  const width = turnDistance(W, double)
  const d = width * p
  const lift = 1 + LIFT * Math.sin(Math.PI * p)
  if (dir > 0) {
    const edge = width - d
    // two pages: the sheet is the old right page; its left side moves half as fast as the page itself
    const left = double ? Math.min(edge, W - d / 2) : 0
    return { edge, old: [0, edge], next: [edge, width], sheet: { of: 'from', shift: -d, span: [left, edge] }, shade: 1, lift }
  }
  const edge = d
  if (double) return { edge, old: [edge, width], next: [0, edge], sheet: { of: 'from', shift: d, span: [edge, Math.max(edge, W + d / 2)] }, shade: -1, lift }
  // one page: the page before comes back in from the left, over the one that is shown
  return { edge, old: [edge, width], next: [0, edge], sheet: { of: 'to', shift: edge - width, span: [0, edge] }, shade: 1, lift }
}

/** Does a finger that is lifted here finish the turn? `speed` in pixels per millisecond, positive in the direction of the turn. */
export const turnFinishes = (progress: number, speed: number) => (speed < -0.3 ? false : progress > 0.25 || (speed > 0.35 && progress > 0.02))
