<script setup lang="ts">
/**
 * A coloring book lying open like a real book: on the left page the words that belong to the picture, on the right page the picture
 * itself. The page turns under the finger like in the picture books (`PageTurner`, Anton 5.12.2026). A tap on the picture goes on to
 * painting. On a tall, narrow screen (a phone held upright) the words lie above the picture and the two turn together as one page.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ColoringBookPage } from '@/utils/coloringBook'
import ColoringSpreadText from '@/components/molecules/ColoringSpreadText.vue'
import ColoringSpreadArt from '@/components/molecules/ColoringSpreadArt.vue'
import PlusBadge from '@/components/atoms/PlusBadge.vue'
import { PLUS_UI } from '@/use/usePremium'
import { prependBaseUrl } from '@/utils/function'
import PageTurner from '@/components/molecules/PageTurner.vue'

const props = defineProps<{
  pages: ColoringBookPage[]
  index: number
  /** The line art to show for a page (from the device when it is there). */
  lineOf: (p: ColoringBookPage) => string
  /** The child's paint of a page (object URL) or ''. */
  layerOf: (i: number) => string
  isLocked: (i: number) => boolean
  /** Has the pictures of a page ready (loaded) before it is shown. */
  prepare: (i: number) => Promise<void>
  /** The arrows beside the book (on by default; a screen with its own page buttons turns them off). */
  arrows?: boolean
}>()

const emit = defineEmits<{ go: [i: number]; paint: [] }>()
const lockImage = prependBaseUrl('images/abenteuer/ui/lock.webp')

const { t } = useI18n({ useScope: 'global' })

/** A tall, narrow screen (a phone held upright): the words lie above the picture. */
const stacked = ref(false)

// the room inside the cover of the book, measured: the turn needs it in pixels
const inner = ref<HTMLElement | null>(null)
const size = ref({ w: 800, h: 500 })
function measure() {
  stacked.value = window.innerWidth < window.innerHeight * 1.25
  const el = inner.value
  if (el && el.clientWidth && el.clientHeight) size.value = { w: el.clientWidth, h: el.clientHeight }
}
let watcher: ResizeObserver | undefined
onMounted(() => {
  measure()
  void nextTick(measure)
  window.addEventListener('resize', measure)
  if (typeof ResizeObserver !== 'undefined' && inner.value) {
    watcher = new ResizeObserver(measure)
    watcher.observe(inner.value)
  }
  void ready()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  watcher?.disconnect()
})

/** The pictures of the pages next door are loaded, so that a finger can pull them in. */
async function ready() {
  for (const i of [props.index + 1, props.index - 1]) {
    if (i >= 0 && i < props.pages.length) await props.prepare(i).catch(() => undefined)
  }
}
watch(() => props.index, () => void ready())

const turner = ref<InstanceType<typeof PageTurner> | null>(null)
let busy = false

/** Turns to the page with this number; ignored while a page is turning. */
async function flip(to: number) {
  if (busy || turner.value?.turn || to < 0 || to >= props.pages.length || to === props.index) return
  busy = true
  try {
    await props.prepare(to)
    turner.value?.turnTo(to)
  } finally {
    busy = false
  }
}

defineExpose({ flip, turner })

// the finger pulls the page over
const SLOP = 10
let start: { x: number; y: number } | null = null
let pull: { x: number; t: number; speed: number } | null = null
let pulled = 0
function onDown(e: PointerEvent) {
  if (e.isPrimary === false) return
  start = { x: e.clientX, y: e.clientY }
  pull = null
}
function onMove(e: PointerEvent) {
  if (!start || e.isPrimary === false) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  if (!pull) {
    if (Math.abs(dx) <= SLOP || Math.abs(dx) <= Math.abs(dy) * 1.4) return
    pull = { x: e.clientX, t: Date.now(), speed: 0 }
  }
  const now = Date.now()
  if (now > pull.t) pull = { x: e.clientX, t: now, speed: (e.clientX - pull.x) / (now - pull.t) }
  pulled = now
  turner.value?.dragMove(Math.sign(dx) * Math.max(0, Math.abs(dx) - SLOP))
}
function onUp(e: PointerEvent) {
  if (!start) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  start = null
  if (pull) {
    const speed = Date.now() - pull.t < 120 ? pull.speed : 0
    pull = null
    pulled = Date.now()
    turner.value?.dragEnd(speed)
    return
  }
  // a quick swipe without any movement in between
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    pulled = Date.now()
    void flip(props.index + (dx < 0 ? 1 : -1))
  }
}
function onCancel() {
  start = null
  if (pull) {
    pull = null
    turner.value?.dragEnd(0)
  }
}
/** The click that ends a pull is no wish to paint. */
function paint() {
  if (Date.now() - pulled > 450) emit('paint')
}

const pageAt = (i: number) => props.pages[i]!
</script>

<template lang="pug">
  div(class="sp-wrap")
    button(v-if="arrows !== false" type="button" class="sp-arrow sp-prev" :disabled="index <= 0" :aria-label="t('app.coloring.prevPage')" @click="flip(index - 1)") ‹

    div(class="sp-book" :class="{ 'is-stacked': stacked }" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onCancel")
      div(ref="inner" class="sp-inner")
        PageTurner(ref="turner" :view="index" :views="pages.length" :page-width="stacked ? size.w : size.w / 2" :page-height="size.h" :double="!stacked" @turned="(i) => emit('go', i)")
          template(#spread="{ view: i }")
            div(class="sp-spread")
              div(class="sp-page sp-left")
                ColoringSpreadText(
                  :key="`t-${i}`"
                  :no="i + 1"
                  :total="pages.length"
                  :title="pageAt(i).title"
                  :reference="pageAt(i).reference"
                  :text="pageAt(i).text"
                  :locked="isLocked(i)"
                )
              div(class="sp-page sp-right" role="button" tabindex="0" :aria-label="t('app.coloring.startPaint')" @click="paint" @keydown.enter="emit('paint')")
                ColoringSpreadArt(
                  :key="`a-${i}`"
                  :line="lineOf(pageAt(i))"
                  :layer="layerOf(i)"
                  :alt="pageAt(i).title"
                  :faded="isLocked(i) && !layerOf(i)"
                )
                span(v-if="isLocked(i)" class="sp-lock")
                  PlusBadge(v-if="PLUS_UI")
                  img(v-else :src="lockImage" alt="" class="sp-lock-img" draggable="false")
          template(#between)
            span(class="sp-spine" aria-hidden="true")

    button(v-if="arrows !== false" type="button" class="sp-arrow sp-next" :disabled="index >= pages.length - 1" :aria-label="t('app.coloring.nextPage')" @click="flip(index + 1)") ›
</template>

<style scoped lang="sass">
$paper: #fffaf0
$cover: #8a5a2c

.sp-wrap
  width: 100%
  max-width: 1040px
  flex: 1 1 auto
  min-height: 260px
  display: flex
  align-items: center
  justify-content: center
  gap: 8px

.sp-arrow
  flex: 0 0 auto
  width: 44px
  height: 64px
  border: 1px solid rgba(20, 24, 32, 0.1)
  border-radius: 14px
  background: rgba(252, 251, 248, 0.88)
  color: #22262e
  font-size: 1.8rem
  font-weight: 800
  line-height: 1
  cursor: pointer
  box-shadow: 0 2px 10px rgba(20, 24, 32, 0.15)

  &:disabled
    opacity: 0.35
    cursor: default

// the book: a cover of brown cloth, the pages in it
.sp-book
  position: relative
  z-index: 3
  flex: 1 1 auto
  align-self: stretch
  max-height: 640px
  min-width: 0
  display: flex
  padding: clamp(6px, 1.6vw, 14px)
  border-radius: 16px
  background: linear-gradient(160deg, #2b7a78, #1d666a 55%, #154e53)
  box-shadow: 0 18px 38px -14px rgba(12, 50, 55, 0.6), inset 0 0 0 2px rgba(215, 186, 126, 0.45)
  touch-action: pan-y
  user-select: none

// the room for the pages inside the cover; the leaf that turns may bulge out over the cover, as a lifted page does
.sp-inner
  position: relative
  flex: 1 1 auto
  min-width: 0
  border-radius: 8px

  :deep(.pt-root)
    position: absolute
    left: 0
    top: 0

.sp-spread
  position: absolute
  inset: 0
  display: grid
  grid-template-columns: 1fr 1fr
  grid-template-rows: minmax(0, 1fr)

.is-stacked .sp-spread
  grid-template-columns: 1fr
  grid-template-rows: auto minmax(0, 1fr)

.sp-page
  position: relative
  min-height: 0
  min-width: 0
  padding: 0
  border: 0
  background: $paper
  overflow: hidden

.sp-left
  border-radius: 8px 0 0 8px
  background: linear-gradient(90deg, #fffaf0 0%, #fffaf0 88%, #efe3cb 100%)

.sp-right
  border-radius: 0 8px 8px 0
  background: #ffffff
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &:focus-visible
    outline: 3px solid #1f3a5f
    outline-offset: -3px

.is-stacked .sp-left
  border-radius: 8px 8px 0 0
  max-height: 34vh
  min-height: 96px
  background: #fffaf0

.is-stacked .sp-right
  border-radius: 0 0 8px 8px

// the shadow of the fold in the middle
.sp-spine
  position: absolute
  z-index: 2
  top: 0
  bottom: 0
  left: 50%
  width: 34px
  margin-left: -17px
  pointer-events: none
  background: radial-gradient(ellipse at center, rgba(70, 45, 15, 0.3), transparent 70%)

.is-stacked .sp-spine
  display: none

.sp-lock
  position: absolute
  right: 10px
  top: 10px

.sp-lock-img
  display: block
  width: 40px
  height: auto
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35))

@media (max-width: 640px)
  .sp-arrow
    width: 32px
    height: 52px
</style>
