/**
 * Swiping between the six main pages (Anton 4.12.2026): a finger drawn to the left opens the next page of the tab bar, to the right the one before.
 * Only on the main pages themselves. Whatever moves sideways by its own right keeps the finger: rows of pictures, sliders, Lamby, the tile that is being
 * sorted, windows and sheets, the painting.
 */
import { onMounted, onUnmounted } from 'vue'
import type { AppNavId } from '@/use/useAppNav'

export type SwipeDirection = 'next' | 'prev'

/** The order of the tab bar. */
export const TAB_ORDER: readonly AppNavId[] = ['home', 'series', 'abenteuer', 'malen', 'spielen', 'profile']

const TAB_OF_PAGE: Readonly<Record<string, AppNavId>> = {
  'app-main': 'home',
  'app-read': 'series',
  'app-adventure': 'abenteuer',
  'app-coloring': 'malen',
  'app-gameroom': 'spielen',
  'app-profile': 'profile'
}

/** How far (px), how long (ms) and how straight a stroke has to be to count as a swipe. */
export const SWIPE_MIN_X = 64
export const SWIPE_MAX_MS = 700
export const SWIPE_STRAIGHT = 1.7
/** The strips at the left and right edge belong to the phone (its own "back" gesture). */
export const SWIPE_EDGE = 24

export function swipeDirection(dx: number, dy: number, ms: number): SwipeDirection | null {
  if (ms > SWIPE_MAX_MS || Math.abs(dx) < SWIPE_MIN_X || Math.abs(dx) < Math.abs(dy) * SWIPE_STRAIGHT) return null
  return dx < 0 ? 'next' : 'prev'
}

/** The tab beside the main page that is shown; none at the two ends and none on any other page. */
export function neighbourTab(routeName: string, direction: SwipeDirection): AppNavId | null {
  const tab = TAB_OF_PAGE[routeName]
  if (!tab) return null
  return TAB_ORDER[TAB_ORDER.indexOf(tab) + (direction === 'next' ? 1 : -1)] ?? null
}

// (`.lg` and `.lc` are Lamby, walking about and in his corner; only the tab bar itself is left out, the pages use `nav` for their big tiles too)
const OWN_TOUCH =
  '.z-bottom-nav, canvas, input, textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="slider"], [data-no-swipe], .lg, .lc, .ac-menu, .ac-menu-shade'
const OPEN_WINDOW = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], .ac-menu'

/** May a stroke that begins on this element turn the page? */
export function mayStartSwipe(target: EventTarget | null, x: number, width: number): boolean {
  if (x < SWIPE_EDGE || x > width - SWIPE_EDGE) return false
  if (!(target instanceof Element)) return false
  if (target.closest(OWN_TOUCH)) return false
  if (Array.from(document.querySelectorAll(OPEN_WINDOW)).some((w) => w.getClientRects().length > 0)) return false
  for (let el: Element | null = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const style = getComputedStyle(el)
    // something that lies over the page (a sheet, a notice, a full screen layer); the painting page is such a layer itself and says so
    if (style.position === 'fixed' && !el.hasAttribute('data-swipe-page')) return false
    // a row that is swiped sideways
    if (el.scrollWidth - el.clientWidth > 8 && (style.overflowX === 'auto' || style.overflowX === 'scroll')) return false
  }
  return true
}

/** Listens for swipes on the whole app (once, in `App.vue`). */
export default function useSwipeTabs(allowed: () => boolean, onSwipe: (direction: SwipeDirection) => void): void {
  let start: { x: number; y: number; at: number } | null = null
  let lastMove: TouchEvent | null = null

  const down = (e: TouchEvent) => {
    lastMove = null
    const t = e.touches[0]
    start = e.touches.length === 1 && t && allowed() && mayStartSwipe(e.target, t.clientX, window.innerWidth) ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null
  }
  const move = (e: TouchEvent) => {
    if (e.touches.length > 1) start = null
    lastMove = e
  }
  const up = (e: TouchEvent) => {
    const from = start
    start = null
    const t = e.changedTouches[0]
    // somebody else took the stroke (a tile being dragged keeps the page still)
    if (!from || !t || e.touches.length > 0 || lastMove?.defaultPrevented || !allowed()) return
    const direction = swipeDirection(t.clientX - from.x, t.clientY - from.y, e.timeStamp - from.at)
    if (direction) onSwipe(direction)
  }
  const cancel = () => {
    start = null
  }

  onMounted(() => {
    document.addEventListener('touchstart', down, { passive: true })
    document.addEventListener('touchmove', move, { passive: true })
    document.addEventListener('touchend', up, { passive: true })
    document.addEventListener('touchcancel', cancel, { passive: true })
  })
  onUnmounted(() => {
    document.removeEventListener('touchstart', down)
    document.removeEventListener('touchmove', move)
    document.removeEventListener('touchend', up)
    document.removeEventListener('touchcancel', cancel)
  })
}
