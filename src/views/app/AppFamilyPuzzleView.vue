<script setup lang="ts">
/**
 * The family game "Puzzle" (Anton 8.12.2026): the child picks one of its own pictures (painted, a book cover, a card it has won), the program cuts it
 * into pieces before its eyes and lays them in a row at the top. That row turns to the left and right like a wheel; a tap turns a piece round its own
 * axis; drawn down, a piece is laid on the free place below. Lamby can join in: after every piece of the child she lays one too (the last one is
 * always the child's). She says nothing here (there are no recordings for this game, and a line without a recording stays silent).
 * Everything happens on the device.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import confetti from 'canvas-confetti'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import useLambi from '@/use/useLambi'
import usePuzzlePictures, { type PuzzlePicture } from '@/use/usePuzzlePictures'
import useSfx from '@/use/useSfx'
import { PUZZLE_LEVELS, PUZZLE_UI, type PuzzleLevel, type PuzzleSource } from '@/data/puzzleWords'
import { toLang } from '@/utils/lambiBrain'
import { fits, gridFor, makeJigsaw, seeded, shuffled, type Jigsaw, type JigsawPiece } from '@/utils/jigsaw'
import { newPoseUrl } from '@/utils/lambyPoses'
import { goBackToOrigin } from '@/utils/navBack'

const { locale } = useI18n({ useScope: 'global' })
const router = useRouter()
const { play } = useSfx()
const lambi = useLambi()
const ui = computed(() => PUZZLE_UI[toLang(String(locale.value))])

// ── what was chosen last (kept on the device) ────────────────────────────────────────────────────────────────────────────────────
const KEY = 'lk-puzzle-v1'
const LEVEL_IDS: PuzzleLevel[] = ['easy', 'mid', 'hard']
const SOURCE_IDS: PuzzleSource[] = ['painted', 'books', 'cards']
const saved = (() => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? {}) as { level?: string; source?: string; lamby?: boolean }
  } catch {
    return {}
  }
})()
const level = ref<PuzzleLevel>(LEVEL_IDS.includes(saved.level as PuzzleLevel) ? (saved.level as PuzzleLevel) : 'easy')
const source = ref<PuzzleSource>(SOURCE_IDS.includes(saved.source as PuzzleSource) ? (saved.source as PuzzleSource) : 'painted')
const lambyWish = ref(saved.lamby !== false)
/** Lamby joins in only while she is switched on at all. */
const withLamby = computed(() => lambyWish.value && lambi.enabled.value)
watch([level, source, lambyWish], () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ level: level.value, source: source.value, lamby: lambyWish.value }))
  } catch {
    // only until the app is closed
  }
})

// ── the pictures ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const pictures = usePuzzlePictures()
const list = computed(() => pictures.bySource.value[source.value])
onMounted(async () => {
  await pictures.load()
  // the first look: a part that has pictures (when "painted" is still empty)
  if (!saved.source && !list.value.length) source.value = SOURCE_IDS.find((s) => pictures.bySource.value[s].length) ?? 'painted'
})

// ── the round that runs ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Screen = 'pick' | 'play'
const screen = ref<Screen>('pick')
const loading = ref(false)
const failed = ref(false)
const picture = ref<PuzzlePicture | null>(null)
const jig = ref<Jigsaw | null>(null)
const done = ref(false)
const ghost = ref(true)

interface Bit {
  piece: JigsawPiece
  /** `cut`: the first moment, the picture lies whole on the board and the cuts are seen; then the pieces go up into the row. */
  where: 'cut' | 'tray' | 'loose' | 'placed'
  /** On its way up into the row (the first moment). */
  up: boolean
  /** How it is turned (degrees, it only grows so that it always turns the same way). */
  turn: number
  /** Its middle while it lies loose (in the coordinates of the picture). */
  x: number
  y: number
  drag: boolean
  /** Lamby carries it to its place. */
  fly: boolean
  by: '' | 'me' | 'lamby'
  /** It lies on top of the other loose pieces (the one that was touched last). */
  z: number
}
const bits = ref<Bit[]>([])
/** The order of the row at the top (ids of the pieces). */
const tray = ref<number[]>([])
const bitOf = (id: number) => bits.value[id]!
const trayBits = computed(() => tray.value.map(bitOf))
const boardBits = computed(() => bits.value.filter((b) => b.where !== 'tray'))
/** The first moment of a round: the picture is cut and the pieces go up into the row; nothing can be touched yet. */
const intro = ref(false)
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const placedCount = computed(() => bits.value.filter((b) => b.where === 'placed').length)
const lambyCount = computed(() => bits.value.filter((b) => b.where === 'placed' && b.by === 'lamby').length)

function loadSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => (img.naturalWidth > 0 && img.naturalHeight > 0 ? resolve({ w: img.naturalWidth, h: img.naturalHeight }) : reject(new Error('empty')))
    img.onerror = () => reject(new Error('picture did not load'))
    img.src = src
  })
}

let seedCount = 0
async function start(p: PuzzlePicture) {
  if (loading.value) return
  play('tap')
  loading.value = true
  failed.value = false
  try {
    const { w, h } = await loadSize(p.src)
    const { count, turned } = PUZZLE_LEVELS[level.value]
    const { cols, rows } = gridFor(count, w, h)
    const seed = (Date.now() + ++seedCount * 7919) >>> 0
    const rnd = seeded(seed)
    const cut = makeJigsaw(cols, rows, w, h, seed)
    picture.value = p
    jig.value = cut
    stopTimers()
    const order = shuffled(cut.pieces.map((q) => q.id), rnd)
    const turns = cut.pieces.map(() => (turned ? Math.floor(rnd() * 4) * 90 : 0))
    const quick = reducedMotion()
    bits.value = cut.pieces.map((piece, i) => ({ piece, where: quick ? 'tray' : 'cut', up: false, turn: turns[i]!, x: 0, y: 0, drag: false, fly: false, by: '', z: 0 }))
    tray.value = quick ? order : []
    done.value = false
    ghost.value = level.value === 'easy'
    screen.value = 'play'
    await nextTick()
    measure()
    if (quick) centreWheel()
    else cutUp(order)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
/**
 * The puzzle is made before the eyes of the child: the picture lies whole on the board with its cuts, then one piece after the other goes up into the
 * row (in the order of the row), and the board is free.
 */
function cutUp(order: number[]) {
  intro.value = true
  const step = Math.min(110, 1500 / order.length)
  order.forEach((id, i) => {
    later(() => (bitOf(id).up = true), 900 + i * step)
    later(() => {
      const b = bitOf(id)
      b.up = false
      b.where = 'tray'
      tray.value = [...tray.value, id]
    }, 900 + i * step + 240)
  })
  later(() => {
    intro.value = false
    centreWheel()
  }, 900 + order.length * step + 300)
}
/** The wheel stands with the middle of the row in its middle. */
function centreWheel() {
  void nextTick(() => {
    wheel.value?.scrollTo?.({ left: Math.floor((tray.value.length - 1) / 2) * SLOT, behavior: reducedMotion() ? 'auto' : 'smooth' })
    onWheelScroll()
  })
}
function again() {
  const p = picture.value
  if (p) void start(p)
}
function toPick() {
  stopTimers()
  intro.value = false
  screen.value = 'pick'
  jig.value = null
  bits.value = []
  tray.value = []
  done.value = false
}
function goBack() {
  if (screen.value === 'play') {
    toPick()
    return
  }
  goBackToOrigin(router, { name: 'app-family' })
}

// ── the size of the board: the picture as big as the room below the row allows ───────────────────────────────────────────────────
const stage = ref<HTMLElement | null>(null)
const board = ref<HTMLElement | null>(null)
const room = reactive({ w: 0, h: 0 })
function measure() {
  const el = stage.value
  if (!el) return
  room.w = el.clientWidth
  room.h = el.clientHeight
}
let observer: ResizeObserver | undefined
watch(stage, (el) => {
  observer?.disconnect()
  if (!el) return
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    observer.observe(el)
  }
})
/** Pixels on the screen for one unit of the picture. */
const k = computed(() => {
  const j = jig.value
  if (!j || !room.w || !room.h) return 0
  return Math.min((room.w - 16) / j.width, (room.h - 16) / j.height)
})
const boardStyle = computed(() => (jig.value ? { width: `${jig.value.width * k.value}px`, height: `${jig.value.height * k.value}px` } : {}))

// ── a piece as it is drawn ───────────────────────────────────────────────────────────────────────────────────────────────────────
const SLOT = 84
const viewBox = (p: JigsawPiece) => `${p.box.x} ${p.box.y} ${p.box.w} ${p.box.h}`
/** In the row: the piece fits its slot whichever way it is turned. */
function trayStyle(b: Bit) {
  const s = (SLOT * 0.94) / Math.max(b.piece.box.w, b.piece.box.h)
  return { width: `${b.piece.box.w * s}px`, height: `${b.piece.box.h * s}px`, transform: `rotate(${b.turn}deg)` }
}
/** On the board: at its place, or where it lies loose. */
function boardStyle2(b: Bit) {
  const s = k.value
  const home = b.where === 'placed' || b.where === 'cut'
  const cx = home ? b.piece.cx : b.x
  const cy = home ? b.piece.cy : b.y
  return {
    width: `${b.piece.box.w * s}px`,
    height: `${b.piece.box.h * s}px`,
    left: `${(cx - b.piece.box.w / 2) * s}px`,
    top: `${(cy - b.piece.box.h / 2) * s}px`,
    transform: b.up ? 'translateY(-36px) scale(0.8)' : `rotate(${home ? 0 : b.turn}deg)${b.drag ? ' scale(1.06)' : ''}`
  }
}
/** The width of the outline, so that it looks the same on every picture. */
const stroke = computed(() => (jig.value ? Math.max(jig.value.width, jig.value.height) / 420 : 1))

// ── the wheel: the row at the top ────────────────────────────────────────────────────────────────────────────────────────────────
const wheel = ref<HTMLElement | null>(null)
/** The slot in the middle of the wheel (it is a little bigger). */
const mid = ref(0)
let wheelFrame = 0
function onWheelScroll() {
  cancelAnimationFrame(wheelFrame)
  wheelFrame = requestAnimationFrame(() => {
    const el = wheel.value
    if (!el) return
    // (the row has half the width of the wheel as room at both ends: the slot i stands in the middle at i slots of scroll)
    mid.value = Math.round(el.scrollLeft / SLOT)
  })
}
function turnWheel(dir: number) {
  const el = wheel.value
  if (!el) return
  play('tap')
  el.scrollBy?.({ left: dir * SLOT * 2, behavior: 'smooth' })
}

// ── the finger ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
interface Touching {
  id: number
  pointer: number
  from: 'tray' | 'loose'
  x0: number
  y0: number
  lifted: boolean
  /** Where it was in the row (it goes back there when it is let go outside the board). */
  slot: number
  touch: boolean
}
let touching: Touching | null = null
const LIFT = 9
/** A finger hides what is under it: the piece is carried a little above it. */
const FINGER_UP = 34

function pointOnBoard(e: PointerEvent, touch: boolean): { x: number; y: number } {
  const r = board.value!.getBoundingClientRect()
  return { x: (e.clientX - r.left) / k.value, y: (e.clientY - r.top - (touch ? FINGER_UP : 0)) / k.value }
}
function down(e: PointerEvent, b: Bit) {
  if (done.value || intro.value || touching || b.where !== 'tray' && b.where !== 'loose' || b.fly || !k.value) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  touching = { id: b.piece.id, pointer: e.pointerId, from: b.where as 'tray' | 'loose', x0: e.clientX, y0: e.clientY, lifted: false, slot: tray.value.indexOf(b.piece.id), touch: e.pointerType !== 'mouse' }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
}
function release() {
  window.removeEventListener('pointermove', move)
  window.removeEventListener('pointerup', up)
  window.removeEventListener('pointercancel', cancel)
  touching = null
}
function move(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  if (!t.lifted) {
    const dx = e.clientX - t.x0
    const dy = e.clientY - t.y0
    // out of the row a finger lifts a piece by drawing it down (to the side the wheel turns); a loose piece and the mouse lift it any way
    const lift = t.from === 'tray' && t.touch ? Math.abs(dy) > LIFT && Math.abs(dy) > Math.abs(dx) * 0.8 : Math.hypot(dx, dy) > LIFT
    if (!lift) return
    t.lifted = true
    if (t.from === 'tray') tray.value = tray.value.filter((id) => id !== t.id)
    b.where = 'loose'
    b.drag = true
    // on top of the others
    bits.value.forEach((o) => (o.z = o === b ? 1 : 0))
  }
  e.preventDefault()
  const p = pointOnBoard(e, t.touch)
  b.x = p.x
  b.y = p.y
}
function up(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  release()
  if (!t.lifted) {
    turn(b)
    return
  }
  b.drag = false
  drop(b, t.slot)
}
function cancel(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  release()
  if (!t.lifted) return
  b.drag = false
  if (t.from === 'tray') backToTray(b, t.slot)
}

/** A tap turns a piece a quarter (only in the levels with turned pieces). */
function turn(b: Bit) {
  if (!PUZZLE_LEVELS[level.value].turned || b.where === 'placed') return
  play('flip')
  b.turn += 90
  if (b.where === 'loose' && jig.value && fits(jig.value, b.piece, b.x, b.y, b.turn)) window.setTimeout(() => place(b, 'me'), 180)
}
function backToTray(b: Bit, slot: number) {
  b.where = 'tray'
  const next = tray.value.filter((id) => id !== b.piece.id)
  next.splice(slot < 0 ? next.length : Math.min(slot, next.length), 0, b.piece.id)
  tray.value = next
}
function drop(b: Bit, slot: number) {
  const j = jig.value
  if (!j) return
  if (fits(j, b.piece, b.x, b.y, b.turn)) {
    place(b, 'me')
    return
  }
  // let go above the board (in the row again) or far outside: back into the row
  const out = Math.min(j.cellW, j.cellH) * 0.5
  if (b.y < -out || b.y > j.height + out || b.x < -out || b.x > j.width + out) {
    backToTray(b, slot)
    return
  }
  // it stays where it was laid (inside the board)
  b.x = Math.min(j.width - j.cellW * 0.4, Math.max(j.cellW * 0.4, b.x))
  b.y = Math.min(j.height - j.cellH * 0.4, Math.max(j.cellH * 0.4, b.y))
  play('tap')
}

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
function stopTimers() {
  timers.splice(0).forEach((t) => window.clearTimeout(t))
}

function place(b: Bit, by: 'me' | 'lamby') {
  if (b.where === 'placed') return
  b.where = 'placed'
  b.drag = false
  b.fly = false
  b.by = by
  b.z = 0
  play('snap', by === 'lamby' ? 0.6 : 1)
  const left = bits.value.length - placedCount.value
  if (!left) {
    later(finish, 500)
    return
  }
  // Lamby's turn: one piece for every piece of the child, never the last one
  if (by === 'me' && withLamby.value && left > 1) later(lambyMoves, 900)
}
/** Lamby takes a piece (out of the row first) and carries it to its place. */
function lambyMoves() {
  const j = jig.value
  if (!j || done.value) return
  const free = bits.value.filter((b) => (b.where === 'tray' || b.where === 'loose') && !b.drag && !b.fly && b.piece.id !== touching?.id)
  if (free.length < 2) return
  const inTray = free.filter((b) => b.where === 'tray')
  const pool = inTray.length ? inTray : free
  const b = pool[Math.floor(Math.random() * pool.length)]!
  if (b.where === 'tray') {
    tray.value = tray.value.filter((id) => id !== b.piece.id)
    // it comes down from the row, above the middle of the board
    b.x = j.width / 2
    b.y = -j.cellH * 0.6
    b.where = 'loose'
  }
  bits.value.forEach((o) => (o.z = o === b ? 1 : 0))
  b.fly = true
  b.by = 'lamby'
  // (one frame later, so that the way is seen)
  later(() => {
    b.x = b.piece.cx
    b.y = b.piece.cy
    b.turn = Math.ceil(b.turn / 360) * 360
  }, 60)
  later(() => place(b, 'lamby'), 820)
}
function finish() {
  done.value = true
  play('fanfare')
  void confetti({ particleCount: 90, spread: 80, startVelocity: 38, origin: { x: 0.5, y: 0.55 }, ticks: 160, scalar: 0.9, disableForReducedMotion: true })
}

onBeforeUnmount(() => {
  stopTimers()
  release()
  observer?.disconnect()
  cancelAnimationFrame(wheelFrame)
})

defineExpose({ bits, tray, place, start, done, intro, lambyMoves })
</script>

<template lang="pug">
  //- ── choosing: how many pieces, with Lamby or not, which picture ──
  div(v-if="screen === 'pick'" class="app-page min-h-screen w-full")
    LkPageHead(:title="ui.title" :subtitle="ui.sub" @back="goBack")
    div(class="pz-pick")
      section(class="pz-card")
        h2(class="pz-label") {{ ui.pieces }}
        div(class="pz-seg" role="radiogroup" :aria-label="ui.pieces")
          button(
            v-for="l in LEVEL_IDS"
            :key="l"
            type="button"
            role="radio"
            :aria-checked="level === l"
            :class="['pz-opt', { 'is-on': level === l }]"
            :data-test="`puzzle-level-${l}`"
            @click="level = l"
          ) {{ ui.levels[l] }}
        label(v-if="lambi.enabled.value" class="pz-lamby" data-test="puzzle-lamby")
          img(class="pz-lamby-img" :src="newPoseUrl('sitzen')" alt="" draggable="false")
          span(class="pz-lamby-text")
            span(class="pz-lamby-title") {{ ui.withLamby }}
            span(class="pz-lamby-hint") {{ ui.withLambyHint }}
          input(v-model="lambyWish" type="checkbox" class="pz-switch" role="switch")

      section(class="pz-card")
        h2(class="pz-label") {{ ui.choose }}
        div(class="pz-seg" role="tablist")
          button(
            v-for="s in SOURCE_IDS"
            :key="s"
            type="button"
            role="tab"
            :aria-selected="source === s"
            :class="['pz-opt', { 'is-on': source === s }]"
            :data-test="`puzzle-source-${s}`"
            @click="source = s"
          ) {{ ui.sources[s] }}
        p(v-if="failed" class="pz-note is-bad" role="alert" data-test="puzzle-failed") {{ ui.failed }}
        p(v-if="loading" class="pz-note" data-test="puzzle-loading") {{ ui.loading }}
        p(v-if="pictures.ready.value && !list.length" class="pz-note" data-test="puzzle-empty") {{ ui.empty[source] }}
        ul(v-else class="pz-grid" data-test="puzzle-pictures")
          li(v-for="p in list" :key="p.id")
            button(type="button" class="pz-thumb" :aria-label="p.title" :disabled="loading" data-test="puzzle-picture" @click="start(p)")
              img(:src="p.src" alt="" loading="lazy" decoding="async" draggable="false")

  //- ── playing ──
  div(v-else class="pz-play" data-test="puzzle-play")
    header(class="pz-bar")
      button(type="button" class="pz-round" :aria-label="ui.back" data-test="puzzle-back" @click="goBack") ‹
      span(class="pz-progress" data-test="puzzle-progress" aria-live="polite") {{ ui.progress.replace('{n}', String(placedCount)).replace('{all}', String(bits.length)) }}
      span(v-if="withLamby" class="pz-mate" data-test="puzzle-mate")
        img(:src="newPoseUrl(done ? 'winken' : 'sitzen')" alt="" draggable="false")
        span(class="pz-mate-n") {{ lambyCount }}
      button(v-if="!done" type="button" :class="['pz-pill', { 'is-on': ghost }]" :aria-pressed="ghost" data-test="puzzle-ghost" @click="ghost = !ghost") {{ ghost ? ui.hidePicture : ui.showPicture }}

    //- the row of pieces: it turns to the left and right like a wheel
    div(class="pz-wheel-row" data-no-swipe)
      button(type="button" class="pz-arrow" :aria-label="ui.wheelLeft" data-test="puzzle-wheel-left" @click="turnWheel(-1)") ‹
      div(ref="wheel" class="pz-wheel" data-test="puzzle-wheel" @scroll.passive="onWheelScroll")
        TransitionGroup(name="pz-slot" tag="div" class="pz-wheel-in")
          button(
            v-for="(b, i) in trayBits"
            :key="b.piece.id"
            type="button"
            :class="['pz-slot', { 'is-mid': i === mid }]"
            :aria-label="ui.pieceLabel"
            data-test="puzzle-tray-piece"
            :data-piece="b.piece.id"
            @pointerdown="down($event, b)"
          )
            svg(class="pz-piece" :viewBox="viewBox(b.piece)" :style="trayStyle(b)" aria-hidden="true")
              defs
                clipPath(:id="`pz-t-${b.piece.id}`")
                  path(:d="b.piece.path")
              image(:href="picture.src" x="0" y="0" :width="jig.width" :height="jig.height" preserveAspectRatio="none" :clip-path="`url(#pz-t-${b.piece.id})`")
              path(class="pz-edge" :d="b.piece.path" :stroke-width="stroke * 2.2")
              path(class="pz-shine" :d="b.piece.path" :stroke-width="stroke")
      button(type="button" class="pz-arrow" :aria-label="ui.wheelRight" data-test="puzzle-wheel-right" @click="turnWheel(1)") ›
    p(v-if="!done && placedCount === 0" :class="['pz-hint', { 'is-wait': intro }]") {{ PUZZLE_LEVELS[level].turned ? ui.hintTurn : ui.hint }}

    //- the free place below: the board
    div(ref="stage" class="pz-stage")
      div(ref="board" :class="['pz-board', { 'is-done': done }]" :style="boardStyle" data-test="puzzle-board")
        img(v-if="picture" :class="['pz-ghost', { 'is-on': ghost || done, 'is-full': done }]" :src="picture.src" alt="" draggable="false")
        svg(
          v-for="b in boardBits"
          :key="b.piece.id"
          :class="['pz-piece', 'pz-on-board', `is-${b.where}`, { 'is-drag': b.drag, 'is-fly': b.fly, 'is-top': b.z, 'is-up': b.up }]"
          :viewBox="viewBox(b.piece)"
          :style="boardStyle2(b)"
          :data-piece="b.piece.id"
          :data-where="b.where"
          data-test="puzzle-board-piece"
          aria-hidden="true"
        )
          defs
            clipPath(:id="`pz-b-${b.piece.id}`")
              path(:d="b.piece.path")
          image(:href="picture.src" x="0" y="0" :width="jig.width" :height="jig.height" preserveAspectRatio="none" :clip-path="`url(#pz-b-${b.piece.id})`")
          path(class="pz-edge" :d="b.piece.path" :stroke-width="stroke * (b.where === 'placed' ? 1.1 : 2.2)")
          path(v-if="b.where === 'loose'" class="pz-shine" :d="b.piece.path" :stroke-width="stroke")
          //- (only the piece itself takes the finger, not the empty corners of its box)
          path(v-if="b.where === 'loose'" class="pz-hit" :d="b.piece.path" @pointerdown="down($event, b)")

      Transition(name="pz-done")
        div(v-if="done" class="pz-done" role="status" data-test="puzzle-done")
          h2(class="pz-done-title") {{ ui.doneTitle }}
          p(class="pz-done-text") {{ withLamby && lambyCount ? ui.doneWithLamby : ui.doneAlone }}
          div(class="pz-done-btns")
            button(type="button" class="lk-btn" data-test="puzzle-again" @click="again") {{ ui.again }}
            button(type="button" class="lk-btn lk-btn--outline" data-test="puzzle-other" @click="toPick") {{ ui.other }}
</template>

<style scoped lang="sass">
// ── choosing ──
.pz-pick
  display: flex
  flex-direction: column
  gap: 14px
  max-width: 760px
  margin: 0 auto
  padding: 6px 16px calc(40px + env(safe-area-inset-bottom, 0px))

.pz-card
  display: flex
  flex-direction: column
  gap: 12px
  padding: 16px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)

.pz-label
  margin: 0
  font-size: 1.1rem
  font-weight: 800

.pz-seg
  display: flex
  gap: 4px
  padding: 4px
  border-radius: 28px
  background: var(--lk-surface-2)
  border: 1px solid var(--lk-line)

.pz-opt
  flex: 1
  min-width: 0
  min-height: 48px
  padding: 4px 6px
  border: 0
  border-radius: 24px
  background: transparent
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  font-size: 0.98rem
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    color: var(--lk-on-accent)

.pz-lamby
  display: flex
  align-items: center
  gap: 12px
  min-height: 56px
  cursor: pointer

.pz-lamby-img
  flex: none
  height: 52px
  width: auto

.pz-lamby-text
  flex: 1
  display: flex
  flex-direction: column
  min-width: 0

.pz-lamby-title
  font-weight: 800

.pz-lamby-hint
  font-size: 0.88rem
  line-height: 1.3
  color: var(--lk-muted)

// a switch: a track with a knob
.pz-switch
  flex: none
  appearance: none
  -webkit-appearance: none
  position: relative
  width: 56px
  height: 32px
  margin: 0
  border-radius: 16px
  border: 1px solid var(--lk-line)
  background: var(--lk-surface-2)
  cursor: pointer
  transition: background 0.15s ease

  &::after
    content: ''
    position: absolute
    top: 3px
    left: 3px
    width: 24px
    height: 24px
    border-radius: 50%
    background: #fff
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35)
    transition: transform 0.15s ease

  &:checked
    background: var(--lk-accent)
    border-color: var(--lk-accent)

  &:checked::after
    transform: translateX(24px)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

.pz-note
  margin: 0
  font-size: 0.98rem
  line-height: 1.4
  color: var(--lk-muted)

  &.is-bad
    color: var(--lk-text)
    font-weight: 700

.pz-grid
  display: grid
  grid-template-columns: repeat(3, minmax(0, 1fr))
  gap: 10px
  margin: 0
  padding: 0
  list-style: none

@media (min-width: 600px)
  .pz-grid
    grid-template-columns: repeat(4, minmax(0, 1fr))

.pz-thumb
  display: block
  width: 100%
  aspect-ratio: 1
  padding: 0
  border: 2px solid var(--lk-line)
  border-radius: 16px
  overflow: hidden
  background: var(--lk-surface-2)
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  img
    display: block
    width: 100%
    height: 100%
    object-fit: cover

  &:active
    transform: scale(0.97)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

// ── playing: the whole screen ──
.pz-play
  position: fixed
  inset: 0
  z-index: 30
  display: flex
  flex-direction: column
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px)
  background: var(--lk-bg)
  color: var(--lk-text)
  user-select: none
  -webkit-user-select: none
  overflow: hidden

.pz-bar
  flex: none
  display: flex
  align-items: center
  gap: 10px
  min-height: 60px
  padding: 6px 12px

.pz-round
  flex: none
  display: grid
  place-items: center
  width: 48px
  height: 48px
  padding: 0 0 4px
  border: 1px solid var(--lk-line)
  border-radius: 50%
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 1.9rem
  line-height: 1
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.pz-progress
  flex: 1
  font-weight: 800
  font-size: 1.1rem

.pz-mate
  display: flex
  align-items: center
  gap: 4px

  img
    height: 44px
    width: auto

.pz-mate-n
  min-width: 26px
  height: 26px
  padding: 0 6px
  border-radius: 13px
  display: grid
  place-items: center
  background: var(--lk-accent)
  color: var(--lk-on-accent)
  font-weight: 800
  font-size: 0.9rem

.pz-pill
  flex: none
  min-height: 44px
  padding: 0 14px
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  font-size: 0.9rem
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    border-color: var(--lk-accent)
    color: var(--lk-on-accent)

// the wheel
.pz-wheel-row
  flex: none
  display: flex
  align-items: center
  gap: 4px
  padding: 0 6px

.pz-arrow
  flex: none
  display: grid
  place-items: center
  width: 40px
  height: 64px
  padding: 0 0 4px
  border: 1px solid var(--lk-line)
  border-radius: 20px
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 1.8rem
  line-height: 1
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.pz-wheel
  flex: 1
  min-width: 0
  height: 108px
  overflow-x: auto
  overflow-y: hidden
  border-radius: 22px
  border: 1px solid var(--lk-line)
  background: var(--lk-surface-2)
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.12)
  scrollbar-width: none
  scroll-snap-type: x proximity
  overscroll-behavior-x: contain
  // the ends fade out: the row goes on like a wheel
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)
  mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)

  &::-webkit-scrollbar
    display: none

.pz-wheel-in
  display: flex
  align-items: center
  height: 100%
  width: max-content
  min-width: 100%
  // (room at both ends, so that the first and the last piece can stand in the middle)
  padding: 0 calc(50% - 42px)

.pz-slot
  flex: none
  display: grid
  place-items: center
  width: 84px
  height: 100px
  padding: 0
  border: 0
  background: transparent
  cursor: grab
  scroll-snap-align: center
  // to the side the wheel turns, down the piece is lifted
  touch-action: pan-x
  -webkit-tap-highlight-color: transparent
  transform: scale(0.84)
  transition: transform 0.18s ease

  &.is-mid
    transform: scale(1.08)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: -4px
    border-radius: 16px

.pz-slot-move, .pz-slot-enter-active, .pz-slot-leave-active
  transition: transform 0.22s ease, opacity 0.18s ease

.pz-slot-enter-from, .pz-slot-leave-to
  opacity: 0

.pz-slot-leave-active
  position: absolute

.pz-piece
  display: block
  overflow: visible
  pointer-events: none
  transition: transform 0.2s ease
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35))

.pz-edge
  fill: none
  stroke: rgba(40, 28, 12, 0.55)
  stroke-linejoin: round

.pz-shine
  fill: none
  stroke: rgba(255, 255, 255, 0.4)
  stroke-linejoin: round

.pz-hint
  flex: none
  margin: 6px 16px 0
  text-align: center
  font-size: 0.95rem
  color: var(--lk-muted)
  transition: opacity 0.3s ease

  &.is-wait
    opacity: 0

// the board
.pz-stage
  position: relative
  flex: 1
  min-height: 0
  display: grid
  // (right below the row, so that the way of a piece is short)
  place-items: start center
  padding: 10px 8px 8px

.pz-board
  position: relative
  border-radius: 6px
  background: var(--lk-surface)
  box-shadow: 0 0 0 2px var(--lk-line), var(--lk-shadow)

.pz-ghost
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  border-radius: 6px
  opacity: 0
  transition: opacity 0.4s ease
  pointer-events: none

  &.is-on
    opacity: 0.22

  &.is-full
    opacity: 1

.pz-on-board
  position: absolute
  z-index: 2
  touch-action: none

  &.is-placed
    z-index: 1
    filter: none
    transition: left 0.16s ease, top 0.16s ease, transform 0.16s ease, opacity 0.5s ease

  // the first moment: the picture whole, with its cuts; then every piece goes up into the row
  &.is-cut
    z-index: 1
    filter: none
    transition: transform 0.24s ease-in, opacity 0.24s ease-in

  &.is-up
    z-index: 4
    opacity: 0

  &.is-top
    z-index: 3

  &.is-drag
    z-index: 5
    transition: none
    filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.4))

  // Lamby carries it: one calm way to its place
  &.is-fly
    z-index: 4
    transition: left 0.72s ease-in-out, top 0.72s ease-in-out, transform 0.72s ease-in-out

// the puzzle is whole: the cuts fade and the picture stands there
.pz-board.is-done .pz-on-board
  opacity: 0

.pz-hit
  fill: transparent
  stroke: none
  pointer-events: all
  cursor: grab
  touch-action: none

.pz-done
  position: absolute
  left: 50%
  bottom: calc(14px + env(safe-area-inset-bottom, 0px))
  transform: translateX(-50%)
  z-index: 8
  width: min(420px, calc(100% - 28px))
  padding: 16px 18px 18px
  border-radius: var(--lk-r-panel)
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  box-shadow: 0 20px 50px -14px rgba(0, 0, 0, 0.55)
  text-align: center

.pz-done-title
  margin: 0
  font-size: 1.6rem
  font-weight: 800

.pz-done-text
  margin: 4px 0 14px
  color: var(--lk-muted)

.pz-done-btns
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 10px

.pz-done-enter-active
  transition: opacity 0.3s ease 0.5s, transform 0.3s ease 0.5s

.pz-done-enter-from
  opacity: 0
  transform: translate(-50%, 16px)

// a phone held wide: the row is slimmer
@media (max-height: 450px) and (orientation: landscape)
  .pz-bar
    min-height: 48px
    padding: 2px 12px

  .pz-wheel
    height: 84px

  .pz-slot
    height: 80px
    transform: scale(0.7)

    &.is-mid
      transform: scale(0.88)

  .pz-hint
    display: none

@media (prefers-reduced-motion: reduce)
  .pz-piece, .pz-slot, .pz-on-board
    transition: none
</style>
