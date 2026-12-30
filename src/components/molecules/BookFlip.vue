<script setup lang="ts">
/**
 * The whole digital picture book, read like a real booklet: it fills the whole screen (nothing but a round back button on top of it), the pages
 * turn under the finger (`PageTurner`, Anton 5.12.2026), and the background is the current page, blurred and dark.
 *
 * Lying on its side the phone shows two pages at a time (a spread: the cover alone on the right, then 2/3, 4/5 …); standing upright it shows
 * one page as large as the screen allows. A finger pulls the page over (and back); a tap on the left or right edge or the arrow keys turn it by
 * itself. Turning the phone keeps the page. Two fingers enlarge and shrink the page (a double tap in the middle does it too); enlarged, one finger
 * moves it and the pages do not turn. Where the person wants less movement the page changes at once. The pages are pictures of one shape (`pages`,
 * in reading order): square as default, or the shape given with `ratio` (width divided by height; a coloring book has upright pages, for example 0.75).
 * With `backCover` the last picture is the back of the book: a white page comes before it, and it stands alone like the cover (Anton 8.12.2026).
 * With `voices` (one per page, where there is a recording) a bar at the bottom reads the page or the whole book aloud, turning the pages by itself
 * (`useBookReading`, Anton 22.12.2026).
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ZIconography from '@/components/atoms/ZIconography.vue'
import PageTurner from '@/components/molecules/PageTurner.vue'
import BookFlipPage, { type BookFlipPage as Page } from '@/components/atoms/BookFlipPage.vue'
import { ZOOM_TAP, clampZoom, zoomAround, type Zoom, type ZoomRoom } from '@/utils/bookZoom'
import { useBookReading } from '@/use/useBookReading'
import type { BookVoice } from '@/utils/bookVoice'

const props = withDefaults(defineProps<{ pages: Page[]; ratio?: number; backCover?: boolean; voices?: (BookVoice | null)[]; /** Only the look inside: the words must not promise the whole book. */ sample?: boolean }>(), { ratio: 1, backCover: false, voices: undefined, sample: false })
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n({ useScope: 'global' })

const w = ref(typeof window === 'undefined' ? 800 : window.innerWidth)
const h = ref(typeof window === 'undefined' ? 600 : window.innerHeight)
/** Lying on its side: two pages at a time. */
const double = computed(() => w.value > h.value * 1.15)
/** The bar with the read-aloud buttons needs this much room below the book (nothing where there is no recording). */
const VOICE_BAR = 64
const hasVoices = computed(() => !!props.voices?.some(Boolean))
const reserve = computed(() => (hasVoices.value ? VOICE_BAR : 0))
/** The shape of a page: width divided by height. */
const shape = computed(() => (props.ratio > 0.2 && props.ratio < 5 ? props.ratio : 1))
/** The height of one page in pixels: as large as the screen allows (two pages side by side lying on the side, else one page). */
const ph = computed(() => Math.max(1, Math.floor(double.value ? Math.min(h.value - reserve.value, w.value / (2 * shape.value)) : Math.min(h.value - reserve.value, w.value / shape.value))))
/** The width of one page. */
const pw = computed(() => Math.max(1, Math.floor(ph.value * shape.value)))

const BLANK: Page = { blank: true }
const hasBack = computed(() => props.backCover && props.pages.length > 2)
/**
 * The pages as they are bound. Before the back there is a white page; lying on the side, where the pages in front of it fill their spread, there are two (the
 * back of the last leaf and the inside of the cover), so that the back always stands alone on the left.
 */
const sheets = computed<Page[]>(() => {
  const p = props.pages
  if (!hasBack.value) return p
  const inside = p.slice(1, -1)
  const white = double.value && inside.length % 2 === 0 ? [BLANK, BLANK] : [BLANK]
  return [p[0]!, ...inside, ...white, p[p.length - 1]!]
})
const count = computed(() => sheets.value.length)
/** The page (0 = the cover) that is at the left of what is shown, kept while the phone is turned. */
const page = ref(0)
const views = computed(() => (double.value ? Math.floor(count.value / 2) + 1 : count.value))
const viewOf = (p: number) => (double.value ? Math.floor((p + 1) / 2) : p)
const pageOf = (v: number) => (double.value ? (v === 0 ? 0 : 2 * v - 1) : v)
const view = computed(() => Math.min(views.value - 1, viewOf(page.value)))
// turned while the back is shown: the white pages before it are not the same number in both shapes, the back stays the back
watch(double, (_now, was) => {
  if (!hasBack.value) return
  const inside = props.pages.length - 2
  const before = inside + 2 + (was && inside % 2 === 0 ? 1 : 0)
  if (page.value >= before - 1) page.value = count.value - 1
})

interface Slots {
  l: Page | null
  r: Page | null
  s: Page | null
}
/** The pictures of a view: left and right page of a spread (the cover is alone on the right), or the one page. */
function slots(v: number): Slots {
  const p = sheets.value
  if (!double.value) return { l: null, r: null, s: p[v] ?? null }
  return v === 0 ? { l: null, r: p[0] ?? null, s: null } : { l: p[2 * v - 1] ?? null, r: p[2 * v] ?? null, s: null }
}

// ── read aloud ──────────────────────────────────────────────────────
/** The recordings in the order of the pages as they are bound (the white pages have none). */
const sheetVoices = computed<(BookVoice | null)[]>(() => {
  const v = props.voices
  if (!v) return []
  const n = props.pages.length
  return sheets.value.map((_, i) => (!hasBack.value || i < n - 1 ? v[i] ?? null : i === sheets.value.length - 1 ? v[n - 1] ?? null : null))
})
/** The recordings of what a view shows, left page before right page. */
function voicesOf(v: number): BookVoice[] {
  const shown = !double.value ? [v] : v === 0 ? [0] : [2 * v - 1, 2 * v]
  return shown.map((i) => sheetVoices.value[i]).filter((x): x is BookVoice => !!x)
}
const reading = useBookReading({
  voicesOf,
  view: () => view.value,
  views: () => views.value,
  double: () => double.value,
  turnOn: () => {
    // not under two fingers that are looking closer at the page
    if (!turner.value || turner.value.turn || gesturing.value) return false
    go(1)
    return true
  },
  rewind: () => {
    page.value = 0
  }
})
const { mode: readingMode, paused: readingPaused, here: voiceHere } = reading
// turned while the book is read: it goes on with what is on show now
watch(double, () => reading.reshaped())

const turner = ref<InstanceType<typeof PageTurner> | null>(null)
/** The view the book turns to (the one that is shown, without a turn). */
const target = computed(() => turner.value?.turn?.to ?? view.value)

/** The fold in the middle is there whenever the view the book turns to has two pages; it lies over the pages and under the sheet that moves. */
const spineOn = computed(() => {
  if (!double.value) return false
  const s = slots(target.value)
  return !!(s.l && s.r)
})

// the current page, blurred and dark, behind the book
const picture = (p: Page | null | undefined): string => (typeof p === 'string' ? p : '')
// it changes when a turn is over, not while the finger goes back and forth (that flickered, Anton 6.12.2026)
const backdrop = computed(() => {
  const s = slots(view.value)
  const own = picture(s.s) || picture(s.r) || picture(s.l)
  if (own) return own
  // only words are on show: the nearest picture of the book lies behind them, blurred
  const here = pageOf(view.value)
  for (let d = 0; d < count.value; d++) {
    const near = picture(sheets.value[here + d]) || picture(sheets.value[here - d])
    if (near) return near
  }
  return ''
})

/** The cover stands alone on the right and the back alone on the left: the book moves so that it is in the middle. */
const offsetOf = (v: number) => {
  if (!double.value) return 0
  if (v === 0) return -pw.value / 2
  return hasBack.value && v === views.value - 1 ? pw.value / 2 : 0
}

// the blurred ground changes softly: two grounds lie one over the other and stay there; a new picture is loaded in the upper one, which then comes in over the
// lower one (Anton 6.12.2026). However fast the pages are turned, only the newest picture is waited for, and nothing is made anew (that flashed black on phones).
const GROUND_MS = 900
const groundBase = ref('')
const groundOver = ref('')
const groundOn = ref(false)
/** The upper ground is made empty again without fading. */
const groundReset = ref(false)
let groundWanted = ''
let groundBusy = false
const later = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
async function changeGround() {
  if (groundBusy) return
  groundBusy = true
  try {
    while (groundWanted && groundWanted !== groundBase.value) {
      const url = groundWanted
      groundOver.value = url
      const img = new Image()
      img.src = url
      await (typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve())
      await frames()
      groundOn.value = true
      await later(GROUND_MS + 60)
      // the lower one takes the picture over unseen, then the upper one goes
      groundBase.value = url
      await frames()
      groundReset.value = true
      groundOn.value = false
      await frames()
      groundReset.value = false
      if (groundWanted === url) groundWanted = ''
    }
  } finally {
    groundBusy = false
  }
}
watch(
  backdrop,
  (url) => {
    if (!url) return
    if (!groundBase.value) {
      groundBase.value = url
      return
    }
    groundWanted = url
    void changeGround()
  },
  { immediate: true }
)

// ── the magnifier ───────────────────────────────────────────────────
const zoom = reactive<Zoom>({ s: 1, x: 0, y: 0 })
const zoomed = computed(() => zoom.s > 1.01)
/** Two fingers or one finger are moving the page: no easing then. */
const gesturing = ref(false)
const room = (): ZoomRoom => ({ w: w.value, h: h.value, bw: double.value ? pw.value * 2 : pw.value, bh: ph.value })
const setZoom = (z: Zoom) => Object.assign(zoom, z)
const resetZoom = () => setZoom({ s: 1, x: 0, y: 0 })
/** Enlarges around a place on the screen (the middle without one), or goes back to the whole page. */
function toggleZoom(clientX = w.value / 2, clientY = h.value / 2) {
  if (zoomed.value) resetZoom()
  else setZoom(zoomAround(zoom, ZOOM_TAP, clientX - w.value / 2, clientY - h.value / 2, room()))
}
// turning the phone: the page that was enlarged is another size now
watch([w, h], resetZoom)
const zoomStyle = computed(() => (zoomed.value ? { transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})` } : {}))

function turned(to: number) {
  page.value = pageOf(to)
  preload()
  reading.turned()
}

function go(dir: 1 | -1) {
  if (turner.value?.turn) return
  resetZoom()
  turner.value?.swipe(dir)
}

// the pictures next door are loaded and unpacked before the finger takes the page, so the turn does not stutter; they are held as long as they are next door
let nextDoor = new Map<string, HTMLImageElement>()
function preload() {
  const held = new Map<string, HTMLImageElement>()
  for (const v of [view.value + 1, view.value - 1, view.value + 2]) {
    if (v < 0 || v >= views.value) continue
    const s = slots(v)
    for (const src of [s.l, s.r, s.s]) {
      if (typeof src !== 'string' || !src) continue
      let img = nextDoor.get(src)
      if (!img) {
        img = new Image()
        img.src = src
        void img.decode?.().catch(() => undefined)
      }
      held.set(src, img)
    }
  }
  nextDoor = held
}

function measure() {
  w.value = window.innerWidth
  h.value = window.innerHeight
}
/** A phone that is turned tells its new size late on some devices: it is asked again a moment later. */
let remeasure: ReturnType<typeof setTimeout>[] = []
function turnedPhone() {
  measure()
  for (const t of remeasure) clearTimeout(t)
  remeasure = [120, 350, 800].map((ms) => setTimeout(measure, ms))
}

// one finger pulls the page over; two fingers enlarge it; one finger moves an enlarged page
let startX = 0
let startY = 0
let swiped = 0
let pinch: { d: number; s: number } | null = null
let drag: { x: number; y: number } | null = null
/** The finger that pulls the page: where it was last and how fast it goes (pixels per millisecond). */
let pull: { x: number; t: number; speed: number } | null = null
/** The first pixels of a movement are a tap that trembles, not a pull. */
const SLOP = 10
const distance = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
function onTouchStart(e: TouchEvent) {
  const p = e.touches[0]
  if (!p) return
  const q = e.touches[1]
  if (q) {
    pinch = { d: Math.max(1, distance(p, q)), s: zoom.s }
    drag = null
    pull = null
    turner.value?.cancel()
    gesturing.value = true
    swiped = Date.now()
    return
  }
  startX = p.clientX
  startY = p.clientY
  drag = zoomed.value ? { x: p.clientX, y: p.clientY } : null
}
function onTouchMove(e: TouchEvent) {
  const p = e.touches[0]
  if (!p) return
  const q = e.touches[1]
  if (pinch && q) {
    const mx = (p.clientX + q.clientX) / 2 - w.value / 2
    const my = (p.clientY + q.clientY) / 2 - h.value / 2
    setZoom(zoomAround(zoom, (pinch.s * distance(p, q)) / pinch.d, mx, my, room()))
    swiped = Date.now()
    return
  }
  if (drag && zoomed.value) {
    // a finger that only trembles is still a tap
    if (Math.hypot(p.clientX - startX, p.clientY - startY) > 8) {
      gesturing.value = true
      swiped = Date.now()
    }
    setZoom(clampZoom({ s: zoom.s, x: zoom.x + p.clientX - drag.x, y: zoom.y + p.clientY - drag.y }, room()))
    drag = { x: p.clientX, y: p.clientY }
    return
  }
  if (pinch || zoomed.value) return
  const dx = p.clientX - startX
  const dy = p.clientY - startY
  if (!pull) {
    if (Math.abs(dx) <= SLOP || Math.abs(dx) <= Math.abs(dy) * 1.2) return
    pull = { x: p.clientX, t: Date.now(), speed: 0 }
  }
  const now = Date.now()
  if (now > pull.t) pull = { x: p.clientX, t: now, speed: (p.clientX - pull.x) / (now - pull.t) }
  swiped = now
  turner.value?.dragMove(Math.sign(dx) * Math.max(0, Math.abs(dx) - SLOP))
}
/** The last finger was lifted from the read-aloud bar (its touches stay there): a two-finger gesture on the page is over too. */
function liftedOnBar(e: TouchEvent) {
  if (pinch && (e.touches?.length ?? 0) === 0) {
    pinch = null
    gesturing.value = false
  }
}
function onTouchEnd(e: TouchEvent) {
  const p = e.changedTouches[0]
  if (!p) return
  if (pinch) {
    // one of the two fingers is up: the rest of this gesture does nothing
    if ((e.touches?.length ?? 0) === 0) {
      pinch = null
      gesturing.value = false
    }
    swiped = Date.now()
    return
  }
  drag = null
  gesturing.value = false
  if (pull) {
    // a finger that rested before it was lifted has no speed
    const speed = Date.now() - pull.t < 120 ? pull.speed : 0
    pull = null
    swiped = Date.now()
    turner.value?.dragEnd(speed)
    return
  }
  if (zoomed.value) return
  const dx = p.clientX - startX
  const dy = p.clientY - startY
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    swiped = Date.now()
    go(dx < 0 ? 1 : -1)
  }
}
/**
 * A tap on the left or right third turns the page (not the one that ended a swipe). A double tap in the middle enlarges the page; an enlarged page only
 * answers to a double tap (back to the whole page), so that a finger that rests on it does not turn it away.
 */
let lastTap = 0
function onTap(e: MouseEvent) {
  if (Date.now() - swiped < 450) return
  const x = e.clientX / Math.max(1, w.value)
  if (!zoomed.value && (x < 0.3 || x > 0.7)) {
    lastTap = 0
    go(x < 0.3 ? -1 : 1)
    return
  }
  if (Date.now() - lastTap < 350) {
    lastTap = 0
    toggleZoom(e.clientX, e.clientY)
  } else lastTap = Date.now()
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1)
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1)
  else if (e.key === '+') setZoom(zoomAround(zoom, zoom.s * 1.5, 0, 0, room()))
  else if (e.key === '-') setZoom(zoomAround(zoom, zoom.s / 1.5, 0, 0, room()))
  else if (e.key === 'Escape') {
    if (zoomed.value) resetZoom()
    else emit('close')
  }
}

onMounted(() => {
  window.addEventListener('resize', turnedPhone)
  window.addEventListener('orientationchange', turnedPhone)
  window.visualViewport?.addEventListener('resize', turnedPhone)
  screen.orientation?.addEventListener?.('change', turnedPhone)
  window.addEventListener('keydown', onKeydown)
  measure()
  preload()
  // the whole screen: where the browser allows it the bars go away (it only works after a tap, and not everywhere)
  try {
    void document.documentElement.requestFullscreen?.().catch(() => undefined)
  } catch {
    // not allowed here: the book still fills the window
  }
})
onBeforeUnmount(() => {
  for (const t of remeasure) clearTimeout(t)
  window.removeEventListener('resize', turnedPhone)
  window.removeEventListener('orientationchange', turnedPhone)
  window.visualViewport?.removeEventListener('resize', turnedPhone)
  screen.orientation?.removeEventListener?.('change', turnedPhone)
  window.removeEventListener('keydown', onKeydown)
  try {
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined)
  } catch {
    // nothing to leave
  }
})

defineExpose({ go, page, double, zoom, toggleZoom, turner, reading })
</script>

<template lang="pug">
  div(class="bf-root" role="group" :aria-label="t(sample ? 'app.library.lookInside' : 'app.read.digitalReading')" @touchstart.passive="onTouchStart" @touchmove.passive="onTouchMove" @touchend.passive="onTouchEnd" @touchcancel.passive="onTouchEnd" @click="onTap")
    div(class="bf-bg is-base" :style="{ backgroundImage: groundBase ? `url(${groundBase})` : 'none' }")
    div(class="bf-bg is-over" :class="{ 'is-in': groundOn, 'is-reset': groundReset }" :style="{ backgroundImage: groundOver ? `url(${groundOver})` : 'none' }")
    button(type="button" class="bf-back" :aria-label="t('app.read.back')" @click.stop="emit('close')")
      ZIconography(name="chevron-left" :size="26")

    //- read aloud: only where there is a recording; a finger on the bar does not turn the page
    div(v-if="hasVoices" class="bf-voice" data-test="voice-bar" @click.stop @touchstart.stop @touchmove.stop @touchend.stop="liftedOnBar" @touchcancel.stop="liftedOnBar")
      template(v-if="readingMode === 'off'")
        button(type="button" class="bf-voice-btn" data-test="voice-page" :disabled="!voiceHere" @click="reading.readPage()")
          ZIconography(name="speaker" :size="20")
          span {{ t('app.read.voicePage') }}
        button(type="button" class="bf-voice-btn is-main" data-test="voice-book" @click="reading.readBook()")
          ZIconography(name="headphones" :size="20")
          span {{ t(sample ? 'app.library.sampleRead' : 'app.read.voiceBook') }}
      template(v-else)
        span(class="bf-voice-status" role="status" data-test="voice-status") {{ readingPaused ? t('app.read.voicePaused') : t('app.read.voiceReading') }}
        button(type="button" class="bf-voice-btn is-main" data-test="voice-pause" @click="readingPaused ? reading.goOn() : reading.pause()") {{ readingPaused ? t('app.read.voiceGo') : t('app.read.voicePause') }}
        button(type="button" class="bf-voice-btn" data-test="voice-stop" @click="reading.stop()") {{ t('app.read.voiceStop') }}

    div(class="bf-zoom" :class="{ 'is-gesturing': gesturing }" :style="[zoomStyle, hasVoices ? { marginBottom: reserve + 'px' } : null]")
      PageTurner(ref="turner" class="bf-book" :class="{ 'is-double': double }" :view="view" :views="views" :page-width="pw" :page-height="ph" :double="double" :offset-of="offsetOf" @turned="turned")
        template(#spread="{ view: v }")
          template(v-if="double")
            div(v-if="slots(v).l" class="bf-half bf-left")
              BookFlipPage(:page="slots(v).l")
            div(v-if="slots(v).r" class="bf-half bf-right")
              BookFlipPage(:page="slots(v).r")
          div(v-else class="bf-single")
            BookFlipPage(v-if="slots(v).s" :page="slots(v).s")
        template(#between="{ turning }")
          div(v-if="double" class="bf-spine" :class="{ 'is-on': spineOn, 'is-flipping': turning }")
</template>

<style scoped lang="sass">
.bf-root
  position: fixed
  inset: 0
  z-index: 2000
  display: flex
  align-items: center
  justify-content: center
  overflow: hidden
  background: #0b0c12
  touch-action: none
  user-select: none
  -webkit-user-select: none
  -webkit-tap-highlight-color: transparent

// the current page, blurred and dark, as the ground the book lies on
.bf-bg
  position: absolute
  inset: -8%
  background-size: cover
  background-position: center
  filter: blur(34px) brightness(0.42) saturate(1.15)
  will-change: opacity

  &.is-over
    opacity: 0
    transition: opacity 900ms ease-in-out

    &.is-in
      opacity: 1

    &.is-reset
      transition: none

// the layer that is enlarged and moved by the magnifier (the book itself keeps its own place and turns inside it)
.bf-zoom
  position: relative
  z-index: 1
  flex: none
  transition: transform 220ms ease-out

  &.is-gesturing
    transition: none

.bf-back
  position: absolute
  z-index: 5
  top: calc(env(safe-area-inset-top, 0px) + 10px)
  width: 46px
  height: 46px
  display: flex
  align-items: center
  justify-content: center
  padding: 0
  border: 1px solid rgba(255, 255, 255, 0.35)
  border-radius: 50%
  background: rgba(15, 16, 24, 0.55)
  color: #fff
  cursor: pointer
  backdrop-filter: blur(6px)

  :deep(.z-icon-outline)
    color: currentColor

.bf-back
  left: calc(env(safe-area-inset-left, 0px) + 10px)

.bf-voice
  position: absolute
  z-index: 5
  left: 50%
  bottom: calc(env(safe-area-inset-bottom, 0px) + 9px)
  transform: translateX(-50%)
  display: flex
  align-items: center
  justify-content: center
  gap: 8px
  width: max-content
  max-width: calc(100% - 12px)

.bf-voice-btn
  min-height: 46px
  display: flex
  align-items: center
  gap: 6px
  padding: 0 14px
  border: 1px solid rgba(255, 255, 255, 0.35)
  border-radius: 999px
  background: rgba(15, 16, 24, 0.66)
  color: #fff
  font-family: inherit
  font-size: 0.9rem
  font-weight: 800
  white-space: nowrap
  cursor: pointer
  backdrop-filter: blur(6px)

  &.is-main
    background: #1d666a
    border-color: rgba(255, 255, 255, 0.55)

  &:disabled
    opacity: 0.45

  :deep(.z-icon-outline)
    color: currentColor

.bf-voice-status
  color: #fff
  font-size: 0.85rem
  font-weight: 700
  white-space: nowrap
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8)

.bf-book
  z-index: 1

.bf-half
  position: absolute
  top: 0
  width: 50%
  height: 100%
  overflow: hidden
  background: #f6f0e1

  img
    display: block
    width: 100%
    height: 100%
    object-fit: cover

.bf-left
  left: 0
  border-radius: 6px 0 0 6px
  box-shadow: -6px 10px 30px rgba(0, 0, 0, 0.5)

.bf-right
  right: 0
  border-radius: 0 6px 6px 0
  box-shadow: 6px 10px 30px rgba(0, 0, 0, 0.5)

// the fold in the middle: a soft shadow on both sides of the spine
.bf-spine
  position: absolute
  z-index: 2
  opacity: 0
  top: 0
  left: calc(50% - 22px)
  width: 44px
  height: 100%
  pointer-events: none
  background: linear-gradient(90deg, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.28) 46%, rgba(0, 0, 0, 0.34) 50%, rgba(0, 0, 0, 0.18) 56%, rgba(0, 0, 0, 0))

  // no fading at all: a shadow that fades in and out next to the turning leaf flickered on some phones (Anton 21.11.2026)
  &.is-on
    opacity: 1

.bf-single
  position: absolute
  inset: 0
  overflow: hidden
  border-radius: 6px
  background: #f6f0e1
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.55)

  img
    display: block
    width: 100%
    height: 100%
    object-fit: cover
</style>
