/**
 * The small picture that is kept with every painting ("thumb"): it is what the main menu, the exhibition and the quiet picture view show.
 * It used to be 280 pixels wide, which looked blurred where a picture is shown big (the card "Keep painting", the exhibition, the view).
 * Now the long side is `THUMB_LONG` pixels (a sharp picture, still about 100 KB as JPEG). Pictures saved earlier keep their small thumb until they are
 * painted on again; `isSharpThumb` tells the two apart so that a view can ask for a new one only when it is worth it.
 */

/** The long side of a new thumb, in pixels. */
export const THUMB_LONG = 800
/** The old thumbs were 280 pixels wide; anything not wider than this counts as small. */
export const OLD_THUMB_WIDTH = 300

/** The size of a thumb for a sheet of the given size: the long side is `long`, the ratio is the one of the sheet, nothing is below 1 pixel. */
export function thumbSize(sheetW: number, sheetH: number, long = THUMB_LONG): { w: number; h: number } {
  const w0 = Math.max(1, sheetW)
  const h0 = Math.max(1, sheetH)
  const r = long / Math.max(w0, h0)
  return { w: Math.max(1, Math.round(w0 * r)), h: Math.max(1, Math.round(h0 * r)) }
}

/** How a picture is framed: the ratio of the stored picture, or the usual 3:4 when nothing is known. Always between 1:3 and 3:1. */
export function frameRatio(meta: { width?: number; height?: number } | null | undefined): number {
  const w = meta?.width ?? 0
  const h = meta?.height ?? 0
  if (!(w > 0) || !(h > 0)) return 3 / 4
  return Math.min(3, Math.max(1 / 3, w / h))
}

/** A preview that can be shown: a picture as a data address, not an empty string and not the "data:," of a failed canvas. */
export function isUsableThumb(thumb: string | null | undefined): boolean {
  return !!thumb && thumb.startsWith('data:image/') && thumb.length > 40
}

/**
 * Makes a preview again from the saved painted layer: the paint on white and, for a picture of a coloring page that is an image, its lines on top.
 * Returns '' when no preview can be made here (no canvas, unreadable layer).
 */
export async function rebuildThumb(
  meta: { width: number; height: number; sourceUrl: string; sourceType: 'image' | 'pdf' | '' },
  drawing: Blob
): Promise<string> {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return ''
  const paint = await createImageBitmap(drawing)
  const { w, h } = thumbSize(meta.width || paint.width, meta.height || paint.height)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(paint, 0, 0, w, h)
  const withoutLines = canvas.toDataURL('image/jpeg', 0.82)
  if (meta.sourceType !== 'image' || !meta.sourceUrl) return withoutLines
  try {
    const lines = new Image()
    lines.crossOrigin = 'anonymous'
    lines.src = meta.sourceUrl
    await lines.decode()
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(lines, 0, 0, w, h)
    return canvas.toDataURL('image/jpeg', 0.82)
  } catch {
    // the line art is not there (offline) or may not be read: the child's paint alone is still the child's picture
    return withoutLines
  }
}
