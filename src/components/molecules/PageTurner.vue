<script setup lang="ts">
/**
 * The turning of the pages of a book (picture books, looks inside, coloring books): it follows the finger and can be pulled back; a tap or a button lets it run
 * by itself (`turnTo`). What a view of the book looks like comes from the slot `spread`; the slot `between` lies over the pages and under the moving sheet (the
 * fold in the middle). Where the pages lie: `utils/pageTurn.ts`. The moving leaf is bent like paper: its page is painted into a picture
 * (`utils/paintDom.ts`) and drawn curved (`utils/pageCurl.ts`). Where the person wants less movement the view changes at once.
 */
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import { turnDistance, turnFinishes, turnGeometry, type Span, type TurnDir } from '@/utils/pageTurn'
import { drawCurl } from '@/utils/pageCurl'
import { paintDom } from '@/utils/paintDom'

const props = defineProps<{
  view: number
  views: number
  pageWidth: number
  pageHeight: number
  /** Two pages side by side (a view is a spread). */
  double: boolean
  /** How far a view is moved to the side (a cover that stands alone is shown in the middle). */
  offsetOf?: (view: number) => number
}>()
const emit = defineEmits<{ turned: [view: number] }>()

/** The time of a turn that runs by itself. */
const TURN_MS = 560

interface Turn {
  dir: TurnDir
  from: number
  to: number
  p: number
  /** under the finger (not running by itself) */
  held: boolean
}
const turn = ref<Turn | null>(null)

const width = computed(() => turnDistance(props.pageWidth, props.double))
const geometry = computed(() => (turn.value ? turnGeometry(props.pageWidth, props.double, turn.value.dir, turn.value.p) : null))

const reduced = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let timer: ReturnType<typeof setTimeout> | undefined
let run = 0

function stop() {
  clearTimeout(timer)
  run++
}
function cancel() {
  stop()
  turn.value = null
}
function finish(done: boolean) {
  const t = turn.value
  stop()
  if (!t) return
  // both in one go: the view that came stays where it is, only the sheet goes
  if (done) emit('turned', t.to)
  turn.value = null
}

/** Lets the sheet run on to the end (1) or back (0). */
function animate(target: 0 | 1, ms: number, ease: (x: number) => number) {
  const t = turn.value
  if (!t) return
  stop()
  const mine = run
  const start = Date.now()
  const p0 = t.p
  t.held = false
  const step = () => {
    if (mine !== run || !turn.value) return
    const x = Math.min(1, (Date.now() - start) / ms)
    turn.value.p = p0 + (target - p0) * ease(x)
    if (x < 1) requestAnimationFrame(step)
    else finish(target === 1)
  }
  requestAnimationFrame(step)
  // where no frames are drawn (a hidden screen) the turn still ends
  timer = setTimeout(() => finish(target === 1), ms + 160)
}

const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const out = (x: number) => 1 - Math.pow(1 - x, 3)
const inRange = (v: number) => v >= 0 && v < props.views

/** Turns to this view by itself. False while a turn is on its way or where there is no such view. */
function turnTo(to: number): boolean {
  if (turn.value || !inRange(to) || to === props.view) return false
  if (reduced()) {
    emit('turned', to)
    return true
  }
  turn.value = { dir: to > props.view ? 1 : -1, from: props.view, to, p: 0, held: false }
  animate(1, TURN_MS, inOut)
  return true
}

/** The finger has moved `dx` pixels to the side since it was put down (negative = to the left = forwards). */
function dragMove(dx: number) {
  if (turn.value && !turn.value.held) return
  const dir: TurnDir = dx < 0 ? 1 : -1
  const to = props.view + dir
  if (!dx || !inRange(to) || reduced()) {
    turn.value = null
    return
  }
  const p = Math.min(1, Math.abs(dx) / width.value)
  if (turn.value && turn.value.dir === dir) turn.value.p = p
  else turn.value = { dir, from: props.view, to, p, held: true }
}

/** The finger is lifted; `speed` in pixels per millisecond, signed like `dx`. Without a turn under the finger nothing happens. */
function dragEnd(speed = 0) {
  const t = turn.value
  if (!t || !t.held) return
  const done = turnFinishes(t.p, -t.dir * speed)
  const rest = done ? 1 - t.p : t.p
  animate(done ? 1 : 0, Math.max(160, Math.round(420 * rest)), out)
}

/** With less movement a swipe changes the view at once. */
function swipe(dir: TurnDir) {
  turnTo(props.view + dir)
}

// the book was turned to another page from outside, or the screen changed its shape: no sheet is left hanging
watch(() => [props.view, props.pageWidth, props.double], cancel)
onBeforeUnmount(cancel)

const offset = computed(() => {
  const of = props.offsetOf
  if (!of) return 0
  const t = turn.value
  return t ? of(t.from) + (of(t.to) - of(t.from)) * t.p : of(props.view)
})
const rootStyle = computed(() => ({ width: `${width.value}px`, height: `${props.pageHeight}px`, transform: `translateX(${offset.value}px)` }))

/** Cuts a layer to a span; at the outer edges of the book the shadows around the pages stay. */
function cut([a, b]: Span) {
  const left = a <= 0.5 ? '-60px' : `${a}px`
  const right = b >= width.value - 0.5 ? '-60px' : `${width.value - b}px`
  return { clipPath: `inset(-60px ${right} -60px ${left})` }
}

/**
 * The view that is shown and the ones next to it are all in the page, always, each with a clip (that does not change its kind when a turn begins). The ones
 * next door lie almost invisible behind the one that is shown, so that they are drawn and ready: a turn that had to build its page first, or give a page a
 * clip for the first time, left a frame of nothing on some phones.
 */
const HIDDEN = 0.01
const layers = computed(() => {
  const t = turn.value
  const g = geometry.value
  const all = new Set<number>([props.view])
  for (const v of [props.view + 1, props.view - 1, t?.from ?? -1, t?.to ?? -1]) if (inRange(v)) all.add(v)
  const whole = cut([0, width.value])
  return [...all].map((v) => {
    if (t && g && v === t.from) return { key: v, style: { ...cut(g.old), zIndex: 1, opacity: 1 } }
    if (t && g && v === t.to) return { key: v, style: { ...cut(g.next), zIndex: 2, opacity: 1 } }
    if (!t && v === props.view) return { key: v, style: { ...whole, zIndex: 1, opacity: 1 } }
    return { key: v, style: { ...whole, zIndex: 0, opacity: HIDDEN } }
  })
})

// ── the leaf ─────────────────────────────────────────────────────────
const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)

const sheet = computed(() => {
  const t = turn.value
  const g = geometry.value
  if (!t || !g) return null
  return { view: g.sheet.of === 'from' ? t.from : t.to, span: g.sheet.span, shift: g.sheet.shift }
})

/** Room around the book in the canvas: the lifted leaf is larger than the page. */
const margin = computed(() => ({ x: Math.ceil(width.value * 0.1), y: Math.ceil(props.pageHeight * 0.14) }))
const canvasStyle = computed(() => ({
  left: `${-margin.value.x}px`,
  top: `${-margin.value.y}px`,
  width: `${width.value + 2 * margin.value.x}px`,
  height: `${props.pageHeight + 2 * margin.value.y}px`
}))
const dots = () => Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)

/**
 * The painted pages the leaf is cut from. The page that lies there is painted in advance, in a quiet moment (painting it only when the finger takes it made the
 * first pull stutter), and the one before it stays, for turning back on a single page.
 */
const painted = new Map<string, HTMLCanvasElement>()
const keyOf = (view: number) => `${view}:${width.value}x${props.pageHeight}`

function paintedPage(view: number): HTMLCanvasElement | null {
  const key = keyOf(view)
  const ready = painted.get(key)
  if (ready) return ready
  const layer = root.value?.querySelector<HTMLElement>(`.pt-layer[data-view="${view}"]`)
  if (!layer) return null
  const page = document.createElement('canvas')
  page.width = Math.round(width.value * dots())
  page.height = Math.round(props.pageHeight * dots())
  const ctx = page.getContext('2d')
  if (!ctx) return null
  ctx.scale(dots(), dots())
  paintDom(layer, ctx)
  painted.set(key, page)
  while (painted.size > 5) painted.delete(painted.keys().next().value!)
  // a picture that is not loaded yet is painted in as soon as it is there
  for (const img of layer.querySelectorAll('img')) {
    if (img.complete) continue
    img.addEventListener(
      'load',
      () => {
        painted.delete(key)
        draw()
      },
      { once: true }
    )
  }
  return page
}

let quiet: ReturnType<typeof setTimeout> | undefined
/** What lies there may have changed (a painting has arrived): it is painted anew in a moment. */
function prepare() {
  clearTimeout(quiet)
  quiet = setTimeout(() => {
    if (turn.value || reduced()) return
    painted.delete(keyOf(props.view))
    // the page that lies there, and the ones next to it
    for (const v of [props.view, props.view + 1, props.view - 1]) if (inRange(v)) paintedPage(v)
  }, 220)
}
onMounted(prepare)
onUpdated(() => {
  if (!turn.value) prepare()
})
// pictures that arrive later are on the page without it being drawn anew
function onPicture() {
  if (!turn.value) prepare()
}
onBeforeUnmount(() => {
  clearTimeout(quiet)
  painted.clear()
})

function draw() {
  const t = turn.value
  const s = sheet.value
  const el = canvas.value
  if (!t || !s || !el) return
  const page = paintedPage(s.view)
  const ctx = page ? el.getContext('2d') : null
  if (!page || !ctx) return
  fit()
  drawCurl(ctx, page, {
    span: s.span,
    shift: s.shift,
    progress: t.p,
    // the fold of the leaf: on the right only where two pages are turned back
    fold: props.double && t.dir < 0 ? 'right' : 'left',
    height: props.pageHeight,
    marginX: margin.value.x,
    marginY: margin.value.y,
    scale: dots()
  })
}
/** The surface is made the right size once, and emptied when the turn is over. */
function fit() {
  const el = canvas.value
  if (!el) return
  const w = Math.round((width.value + 2 * margin.value.x) * dots())
  const h = Math.round((props.pageHeight + 2 * margin.value.y) * dots())
  if (el.width !== w || el.height !== h) {
    el.width = w
    el.height = h
  }
  if (!turn.value) el.getContext('2d')?.clearRect(0, 0, el.width, el.height)
}
watch(() => [width.value, props.pageHeight, !!turn.value], fit, { flush: 'post' })
onMounted(fit)
// after the page has been brought up to date, so that the pages to paint from are there
watch(() => (turn.value ? `${turn.value.from}>${turn.value.to}:${turn.value.p}` : ''), draw, { flush: 'post' })

defineExpose({ turnTo, swipe, dragMove, dragEnd, cancel, turn })
</script>

<template lang="pug">
  div(ref="root" class="pt-root" :class="{ 'is-turning': !!turn }" :style="rootStyle" @load.capture="onPicture")
    div(v-for="l in layers" :key="l.key" class="pt-layer" :data-view="l.key" :style="l.style")
      slot(name="spread" :view="l.key")
    slot(name="between" :to="turn ? turn.to : view" :turning="!!turn")
    //- the surface the leaf is drawn on stays where it is, empty between two turns: one that was made anew for every turn flashed black on some phones
    div(class="pt-sheet" :class="[turn && turn.dir > 0 ? 'is-fwd' : 'is-back', { 'is-on': !!sheet }]" :data-view="sheet ? sheet.view : undefined" :data-shift="sheet ? Math.round(sheet.shift) : undefined" aria-hidden="true")
      canvas(ref="canvas" class="pt-canvas" :style="canvasStyle")
</template>

<style scoped lang="sass">
.pt-root
  position: relative
  flex: none

.pt-layer
  position: absolute
  inset: 0

.pt-sheet
  position: absolute
  inset: 0
  z-index: 4
  pointer-events: none
  // empty between two turns, but never taken away
  opacity: 0

  &.is-on
    opacity: 1

.pt-canvas
  position: absolute
  display: block
  max-width: none
</style>
