/**
 * The curved leaf (Anton 5.12.2026: the sheet bulges like a page of a real book, it is no flat board). The picture of the page is cut into narrow upright strips;
 * near the fold the leaf stands highest, so the strips there are drawn larger and packed closer, towards the free edge it lies down again. That bends the lines
 * of the words and the upper and lower edge of the leaf. Light and shade follow the bend, and the leaf throws a soft shadow on the pages under it.
 */

/** How far the leaf is lifted: nothing at the start and at the end of the turn. */
export const curlAmount = (progress: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, progress))), 0.6)

/** The size of the leaf at the place `u` (0 = the fold, 1 = the free edge) compared with the flat page. */
export const curlHeight = (u: number, k: number) => 1 + k * (0.045 + 0.15 * Math.cos((Math.min(1, Math.max(0, u)) * Math.PI) / 2))

/** Which place of the page is seen at the place `u` of the leaf: packed closer near the fold, stretched near the free edge. */
export const curlSource = (u: number, k: number) => u + 0.075 * k * Math.sin(Math.PI * u)

export interface CurlSheet {
  /** Where the sheet lies, flat, in the coordinates of the book. */
  span: readonly [number, number]
  /** How far its picture is pushed. */
  shift: number
  progress: number
  /** The side the fold is on. */
  fold: 'left' | 'right'
  height: number
  /** Room around the book in the canvas. */
  marginX: number
  marginY: number
  /** Device pixels per pixel, of the canvas and of the picture of the page. */
  scale: number
}

/** Draws the leaf out of `page` (the picture of the whole view it is cut from). */
export function drawCurl(ctx: CanvasRenderingContext2D, page: CanvasImageSource, s: CurlSheet) {
  const [a, b] = s.span
  const w = b - a
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (w < 1) return
  const k = curlAmount(s.progress)
  const H = s.height
  const centre = (a + b) / 2
  const wide = 1 + k * 0.1
  // u runs from the fold to the free edge, whichever side the fold is on
  const place = (u: number) => centre + (s.fold === 'left' ? a + u * w - centre : b - u * w - centre) * wide
  const source = (u: number) => (s.fold === 'left' ? a + curlSource(u, k) * w : b - curlSource(u, k) * w) - s.shift

  ctx.setTransform(s.scale, 0, 0, s.scale, s.marginX * s.scale, s.marginY * s.scale)
  const strips = Math.max(8, Math.min(90, Math.ceil(w / 6)))
  for (let i = 0; i < strips; i++) {
    const u0 = i / strips
    const u1 = (i + 1) / strips
    const from = Math.min(source(u0), source(u1))
    const to = Math.max(source(u0), source(u1))
    const left = Math.min(place(u0), place(u1))
    const right = Math.max(place(u0), place(u1))
    const h = H * curlHeight((u0 + u1) / 2, k)
    // a hair wider than the strip, so no light shows between two strips
    ctx.drawImage(page, from * s.scale, 0, Math.max(1, (to - from) * s.scale), H * s.scale, left, (H - h) / 2, right - left + 0.8, h)
  }
  if (k < 0.01) return

  // light and shade of the bend, only on the leaf itself
  const fold = place(0)
  const free = place(1)
  ctx.globalCompositeOperation = 'source-atop'
  const light = ctx.createLinearGradient(fold, 0, free, 0)
  light.addColorStop(0, `rgba(0,0,0,${0.3 * k})`)
  light.addColorStop(0.16, 'rgba(0,0,0,0)')
  light.addColorStop(0.4, `rgba(255,255,255,${0.2 * k})`)
  light.addColorStop(0.68, 'rgba(255,255,255,0)')
  light.addColorStop(0.9, `rgba(0,0,0,${0.1 * k})`)
  light.addColorStop(1, `rgba(255,255,255,${0.1 * k})`)
  ctx.fillStyle = light
  ctx.fillRect(-s.marginX, -s.marginY, ctx.canvas.width / s.scale, ctx.canvas.height / s.scale)

  // the shadow on the pages underneath, beside the free edge and (fainter) beside the fold
  ctx.globalCompositeOperation = 'destination-over'
  const shadow = (edge: number, u: number, towards: 1 | -1, reach: number, strength: number) => {
    const h = H * curlHeight(u, k)
    const g = ctx.createLinearGradient(edge, 0, edge + towards * reach, 0)
    g.addColorStop(0, `rgba(0,0,0,${strength * k})`)
    g.addColorStop(0.4, `rgba(0,0,0,${strength * 0.4 * k})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(towards > 0 ? edge : edge - reach, (H - h) / 2 + 3, reach, h - 6)
  }
  const out: 1 | -1 = s.fold === 'left' ? 1 : -1
  const reach = Math.min(60, 18 + w * 0.14)
  shadow(free, 1, out, reach, 0.5)
  shadow(fold, 0, out > 0 ? -1 : 1, reach * 0.6, 0.3)
  ctx.globalCompositeOperation = 'source-over'
}
