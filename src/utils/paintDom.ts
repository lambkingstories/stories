/**
 * Paints what a page of a book shows into a canvas, so that the leaf that turns can be bent (`pageCurl.ts`): the pictures, the plain and the shaded grounds, the
 * borders and the words, each where the browser has laid it. It knows only what the pages of the app use.
 */
const COLOR = /(rgba?\([^)]*\)|transparent)\s*(-?[\d.]+%)?/g

const visible = (c: string) => !!c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)

interface Box {
  x: number
  y: number
  w: number
  h: number
}

function round(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath()
  if (r > 0 && typeof ctx.roundRect === 'function') ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(r, b.w / 2, b.h / 2))
  else ctx.rect(b.x, b.y, b.w, b.h)
}

/** A shaded ground (`linear-gradient` is taken from side to side, `radial-gradient` from the middle). */
function gradient(ctx: CanvasRenderingContext2D, css: string, b: Box): CanvasGradient | null {
  if (!css || !css.includes('gradient(')) return null
  const stops = [...css.matchAll(COLOR)].map((m) => ({ color: m[1]!, at: m[2] ? parseFloat(m[2]) / 100 : null }))
  if (stops.length < 2) return null
  const g = css.startsWith('radial')
    ? ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h * 0.4, 0, b.x + b.w / 2, b.y + b.h * 0.4, Math.max(b.w, b.h) * 0.75)
    : ctx.createLinearGradient(b.x, 0, b.x + b.w, 0)
  stops.forEach((s, i) => g.addColorStop(Math.min(1, Math.max(0, s.at ?? i / (stops.length - 1))), s.color === 'transparent' ? 'rgba(255,255,255,0)' : s.color))
  return g
}

function picture(ctx: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement, b: Box, fit: string) {
  const nw = img instanceof HTMLImageElement ? img.naturalWidth : img.width
  const nh = img instanceof HTMLImageElement ? img.naturalHeight : img.height
  if (!nw || !nh) return
  if (fit !== 'cover' && fit !== 'contain') {
    ctx.drawImage(img, b.x, b.y, b.w, b.h)
    return
  }
  const scale = fit === 'cover' ? Math.max(b.w / nw, b.h / nh) : Math.min(b.w / nw, b.h / nh)
  const w = nw * scale
  const h = nh * scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(b.x, b.y, b.w, b.h)
  ctx.clip()
  ctx.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h)
  ctx.restore()
}

/** Paints `root` and everything in it; (0, 0) is its upper left corner. */
export function paintDom(root: HTMLElement, ctx: CanvasRenderingContext2D) {
  const base = root.getBoundingClientRect()
  const zoom = root.offsetWidth && base.width ? base.width / root.offsetWidth : 1
  const boxOf = (r: DOMRect): Box => ({ x: (r.left - base.left) / zoom, y: (r.top - base.top) / zoom, w: r.width / zoom, h: r.height / zoom })

  const words = (text: Text, style: CSSStyleDeclaration) => {
    const value = text.textContent ?? ''
    if (!value.trim()) return
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    ctx.fillStyle = style.color
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
    const range = document.createRange()
    for (const m of value.matchAll(/\S+/g)) {
      range.setStart(text, m.index)
      range.setEnd(text, m.index + m[0].length)
      const r = range.getClientRects?.()[0]
      if (!r) continue
      const b = boxOf(r)
      ctx.fillText(style.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0], b.x, b.y + b.h / 2)
    }
  }

  const walk = (el: Element) => {
    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return
    const b = boxOf(el.getBoundingClientRect())
    ctx.save()
    const opacity = parseFloat(style.opacity)
    if (opacity < 1) ctx.globalAlpha *= opacity
    const radius = parseFloat(style.borderTopLeftRadius) || 0
    if (visible(style.backgroundColor)) {
      ctx.fillStyle = style.backgroundColor
      round(ctx, b, radius)
      ctx.fill()
    }
    const shade = gradient(ctx, style.backgroundImage, b)
    if (shade) {
      ctx.fillStyle = shade
      round(ctx, b, radius)
      ctx.fill()
    }
    const border = parseFloat(style.borderTopWidth) || 0
    if (border && style.borderTopStyle !== 'none' && visible(style.borderTopColor)) {
      ctx.strokeStyle = style.borderTopColor
      ctx.lineWidth = border
      round(ctx, { x: b.x + border / 2, y: b.y + border / 2, w: b.w - border, h: b.h - border }, radius)
      ctx.stroke()
    }
    if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) {
      if (style.mixBlendMode === 'multiply') ctx.globalCompositeOperation = 'multiply'
      if (style.filter && style.filter !== 'none' && 'filter' in ctx) ctx.filter = style.filter
      picture(ctx, el, b, style.objectFit)
    } else {
      if (style.overflow !== 'visible' && style.overflow !== '') {
        ctx.beginPath()
        ctx.rect(b.x, b.y, b.w, b.h)
        ctx.clip()
      }
      for (const child of el.childNodes) {
        if (child instanceof Text) words(child, style)
        else if (child instanceof HTMLElement) walk(child)
      }
    }
    ctx.restore()
  }

  for (const child of root.children) walk(child)
}
