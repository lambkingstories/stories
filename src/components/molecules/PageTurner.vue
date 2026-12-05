<script setup lang="ts">
/**
 * The turning of the pages of a book (picture books, looks inside, coloring books): it follows the finger and can be pulled back; a tap or a button lets it run
 * by itself (`turnTo`). What a view of the book looks like comes from the slot `spread`; the slot `between` lies over the pages and under the moving sheet (the
 * fold in the middle). The shape of the turn: `utils/pageTurn.ts`. Where the person wants less movement the view changes at once.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { turnDistance, turnFinishes, turnGeometry, type Span, type TurnDir } from '@/utils/pageTurn'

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

const layers = computed(() => {
  const t = turn.value
  const g = geometry.value
  if (!t || !g) return [{ key: props.view, style: {} }]
  return [
    { key: t.from, style: cut(g.old) },
    { key: t.to, style: cut(g.next) }
  ]
})

const sheet = computed(() => {
  const t = turn.value
  const g = geometry.value
  if (!t || !g) return null
  const [a, b] = g.sheet.span
  const shade = Math.min(46, props.pageWidth * 0.13)
  const strength = Math.min(1, Math.sin(Math.PI * t.p) * 2.2)
  return {
    view: g.sheet.of === 'from' ? t.from : t.to,
    lift: { transform: `scale(${g.lift})`, transformOrigin: `${(a + b) / 2}px 50%` },
    window: { clipPath: `inset(0 ${width.value - b}px 0 ${a}px)` },
    shift: { transform: `translateX(${g.sheet.shift}px)` },
    shade: { left: `${g.shade > 0 ? g.edge : g.edge - shade}px`, width: `${shade}px`, opacity: strength },
    // the other side of the sheet throws a faint shade too
    fold: a > 0.5 && g.shade > 0 ? { left: `${a - shade / 2}px`, width: `${shade / 2}px`, opacity: strength } : g.shade < 0 && b < width.value - 0.5 ? { left: `${b}px`, width: `${shade / 2}px`, opacity: strength } : null
  }
})

defineExpose({ turnTo, swipe, dragMove, dragEnd, cancel, turn })
</script>

<template lang="pug">
  div(class="pt-root" :class="{ 'is-turning': !!turn }" :style="rootStyle")
    div(v-for="l in layers" :key="l.key" class="pt-layer" :style="l.style")
      slot(name="spread" :view="l.key")
    slot(name="between" :to="turn ? turn.to : view" :turning="!!turn")
    template(v-if="sheet")
      div(class="pt-shade" :class="turn && turn.dir > 0 ? 'is-fwd' : (double ? 'is-back' : 'is-fwd')" :style="sheet.shade" aria-hidden="true")
      div(class="pt-sheet" :class="turn && turn.dir > 0 ? 'is-fwd' : 'is-back'" :style="sheet.lift" aria-hidden="true")
        div(class="pt-window" :style="sheet.window")
          div(class="pt-moving" :style="sheet.shift")
            slot(name="spread" :view="sheet.view")
        div(v-if="sheet.fold" class="pt-fold" :class="turn && turn.dir > 0 ? 'is-fwd' : 'is-back'" :style="sheet.fold")
</template>

<style scoped lang="sass">
.pt-root
  position: relative
  flex: none

.pt-layer
  position: absolute
  inset: 0
  z-index: 1

.pt-shade
  position: absolute
  z-index: 3
  top: 0
  height: 100%
  pointer-events: none

  &.is-fwd
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.14) 45%, rgba(0, 0, 0, 0))

  &.is-back
    background: linear-gradient(270deg, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.14) 45%, rgba(0, 0, 0, 0))

.pt-sheet
  position: absolute
  inset: 0
  z-index: 4
  pointer-events: none

.pt-window
  position: absolute
  inset: 0

.pt-moving
  position: absolute
  inset: 0

.pt-fold
  position: absolute
  top: 0
  height: 100%

  &.is-fwd
    background: linear-gradient(270deg, rgba(0, 0, 0, 0.26), rgba(0, 0, 0, 0))

  &.is-back
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.26), rgba(0, 0, 0, 0))
</style>
