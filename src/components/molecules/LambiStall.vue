<script setup lang="ts">
/**
 * "Lamby's stall" (Anton 3.12.2026): how busy he is (active, less active, not there), how loud he speaks or whether he is mute, and in a few
 * words how he is used. His loudness is his own; as long as nobody has touched it he is as loud as the reading voice.
 * Since 8.12.2026 (Anton) her settings and the words about her are at the stall itself, on the page "Spielen": a round button at the top right of the
 * card opens them in a window. The carrot: tapped, she runs home across the page (when she is out), sits down in her stall and eats it up bite by bite.
 * One carrot an hour: after it she says "thank you, I am full" and walks out again (Anton 8.12.2026). The carrot nods while she is hungry and is
 * pale until she takes the next one.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambi from '@/use/useLambi'
import useLambiNeeds, { CARROT_MS } from '@/use/useLambiNeeds'
import { hushLambi, lambiMouth, lambiTalking, lambiVolume, soundIsOn, speakLambi, turnSoundOff, turnSoundOn } from '@/use/useLambiVoice'
import { CORNER_UI } from '@/data/lambiControls'
import { STALL_UI } from '@/data/lambiStall'
import { toLang } from '@/utils/lambiBrain'
import { prependBaseUrl } from '@/utils/function'
import { newPoseUrl, speakingPose } from '@/utils/lambyPoses'

/**
 * `part`: the whole stall (default), the painted stall with the carrot and the round button to her settings (the page "Spielen", Lamby's own place),
 * or only her settings.
 */
const props = withDefaults(defineProps<{ part?: 'all' | 'scene' | 'settings' }>(), { part: 'all' })
const showScene = computed(() => props.part !== 'settings')
const showSettings = computed(() => props.part !== 'scene')
/** The window with her settings (only with `part="scene"`, where they are not on the page itself). */
const sheet = ref(false)
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') sheet.value = false
}
watch(sheet, (open) => {
  if (open) document.addEventListener('keydown', onKey)
  else document.removeEventListener('keydown', onKey)
})
const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambi()
const lang = computed(() => toLang(String(locale.value)))
const ui = computed(() => STALL_UI[lang.value])

type Level = 'active' | 'calm' | 'off'
const level = computed<Level>(() => (!lambi.enabled.value ? 'off' : lambi.calm.value ? 'calm' : 'active'))
function setLevel(next: Level) {
  if (next === 'off') hushLambi()
  else lambi.setCalm(next === 'calm')
  lambi.setEnabled(next !== 'off')
}

// his stall: the painted house (when its picture is there) and Lamby in it while he is at home
const home = computed(() => !!lambi.pinned.value)
const house = ref(true)
function goOrCome() {
  if (home.value) lambi.unpin()
  else {
    hushLambi()
    lambi.setAlong(false)
    lambi.pin(0, 0)
  }
}

// her food: while she eats she stands at the manger and munches (two pictures one after the other)
const needs = useLambiNeeds()

const meal = computed(() => (home.value ? needs.busy.value : null))
const munch = ref(0)
let munchTimer: ReturnType<typeof setInterval> | undefined
/** How far the carrot is eaten: 0 whole, 1 to 3 bitten off more and more, 4 gone. */
const bite = ref(0)
const carrotMeal = computed(() => !!meal.value && needs.food.value === 'karotte')
function readBite() {
  bite.value = carrotMeal.value ? Math.min(4, Math.floor(((Date.now() - needs.since.value) / CARROT_MS) * 4.6)) : 0
}
watch(meal, (m) => {
  clearInterval(munchTimer)
  munch.value = 0
  readBite()
  if (m)
    munchTimer = setInterval(() => {
      munch.value = (munch.value + 1) % 2
      readBite()
    }, 380)
}, { immediate: true })
const carrotPic = (n: number) => prependBaseUrl(`images/maskottchen/futter/${n ? `karotte-biss-${n}` : 'karotte'}.webp`)
onBeforeUnmount(() => {
  clearInterval(munchTimer)
  clearInterval(walkTimer)
  clearTimeout(arriveTimer)
  clearTimeout(fullTimer)
  // left in the middle of her way home: she arrives all the same and eats
  if (walker.value && !walker.value.out) {
    needs.setVisit('eat')
    needs.feed()
  }
  document.removeEventListener('keydown', onKey)
})
const lambPose = computed(() =>
  // (the carrot gone, she stops chewing at once)
  meal.value && !(carrotMeal.value && bite.value >= 4) ? (`essen-${munch.value + 1}` as const) : lambiTalking.value ? (speakingPose('sitzen', lambiMouth.value) ?? 'sitzen') : 'sitzen'
)

// feeding: the small round carrot at the bottom right of her stall can be tapped at any time (Anton 8.12.2026). She still gets hungry once an hour (then
// the carrot nods, and if nobody gives it she goes to the stall by herself after a while). Anton 6.12.2026: no row of food buttons, one small carrot is enough.
const now = ref(Date.now())
let clock: ReturnType<typeof setInterval> | undefined
onMounted(() => (clock = setInterval(() => (now.value = Date.now()), 20000)))
onBeforeUnmount(() => clearInterval(clock))
const hungry = computed(() => needs.wants(now.value).eat)
const left = computed(() => {
  void needs.fed.value.n
  return needs.carrotsLeft(now.value)
})
/** She is on her way across the page: where her feet are, how she looks, and how long the way takes. */
const walker = ref<{ x: number; y: number; step: number; back: boolean; ms: number; out: boolean } | null>(null)
let walkTimer: ReturnType<typeof setInterval> | undefined
let arriveTimer: ReturnType<typeof setTimeout> | undefined
const scene = ref<HTMLElement | null>(null)
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const WALK_MS = 2200
const canFeed = computed(() => !needs.busy.value && !walker.value)
/** Her words beside her ("thank you, I am full"). */
const bubble = ref('')
let fullTimer: ReturnType<typeof setTimeout> | undefined
function sayFull() {
  bubble.value = ui.value.full
  speakLambi([ui.value.full], lang.value)
  clearTimeout(fullTimer)
  fullTimer = setTimeout(() => (bubble.value = ''), 4200)
}
function feed() {
  if (!canFeed.value) return
  now.value = Date.now()
  if (!left.value) {
    sayFull()
    return
  }
  bubble.value = ''
  if (home.value || !lambi.enabled.value) {
    needs.feed()
    return
  }
  void runHome()
}
/** Her place in the stall and a point beyond the edge of the screen: the two ends of her way. */
function wayEnds() {
  const r = scene.value?.getBoundingClientRect()
  if (!r || !r.width || reducedMotion()) return null
  const stall = { x: r.left + r.width / 2, y: r.bottom - r.height * 0.05 }
  const left = stall.x > window.innerWidth * 0.35
  const edge = { x: left ? -70 : window.innerWidth + 70, y: Math.max(150, stall.y - window.innerHeight * 0.45) }
  return { stall, edge, left }
}
/** She walks from one end to the other, over the whole page. */
function walk(from: { x: number; y: number }, to: { x: number; y: number }, back: boolean, out: boolean, then?: () => void) {
  clearInterval(walkTimer)
  clearTimeout(arriveTimer)
  walker.value = { ...from, step: 0, back, ms: 0, out }
  let n = 0
  walkTimer = setInterval(() => walker.value && (walker.value.step = ++n % 4), 130)
  // (one frame later, so that the way is seen)
  arriveTimer = setTimeout(() => {
    if (!walker.value) return
    walker.value = { ...walker.value, ...to, ms: WALK_MS }
    arriveTimer = setTimeout(() => {
      clearInterval(walkTimer)
      walker.value = null
      then?.()
    }, WALK_MS)
  }, 40)
}
/** From the far corner of the screen to her place in the stall, then she sits down and eats. */
async function runHome() {
  hushLambi()
  lambi.setAlong(false)
  lambi.pin(0, 0)
  await nextTick()
  // (she was out: after the meal she goes out again)
  const arrive = () => {
    needs.setVisit('eat')
    needs.feed()
  }
  const way = wayEnds()
  if (!way) {
    arrive()
    return
  }
  walk(way.edge, way.stall, !way.left, false, arrive)
}
// the carrot is eaten up: she says thank you, and when she leaves the stall after it she is seen walking out
let leaving = false
watch(
  () => needs.busy.value,
  (is, was) => {
    if (was && !is && needs.food.value === 'karotte' && home.value) {
      leaving = true
      sayFull()
    }
  }
)
watch(home, async (is) => {
  if (is || !leaving) return
  leaving = false
  await nextTick()
  const way = wayEnds()
  if (way) walk(way.stall, way.edge, way.left, true)
})
/** One line below the picture: what she does, or that she is hungry. */
const stateLine = computed(() => (meal.value ? ui.value.eating : walker.value && !walker.value.out ? ui.value.coming : hungry.value && left.value ? ui.value.wantsEat : home.value ? ui.value.inside : ui.value.outside))
const gearSrc = prependBaseUrl('images/icons/ui/zahnrad.webp')

const mute = computed(() => !soundIsOn())
const percent = computed(() => Math.round(lambiVolume() * 100))
/** A sentence of his own, so that one hears how loud he is now. */
const probe = () => void speakLambi([CORNER_UI[lang.value].right], lang.value)
function toggleMute() {
  if (mute.value) {
    turnSoundOn()
    probe()
    return
  }
  turnSoundOff()
}
function onSlide(e: Event) {
  lambi.setVolume(Number((e.target as HTMLInputElement).value) / 100)
  lambi.setVoiceOn(true)
}
</script>

<template lang="pug">
  section(class="stall" data-test="lambi-stall" aria-labelledby="stall-title")
    div(class="stall-top")
      h3(id="stall-title" class="stall-title") {{ part === 'settings' ? ui.settingsTitle : ui.title }}
      //- the round button to her settings and the words about her
      button(v-if="part === 'scene'" type="button" class="stall-gear" data-test="stall-settings" :aria-label="ui.settingsOpen" @click="sheet = true")
        img(:src="gearSrc" alt="" draggable="false")
    //- (switched off there is no stall to see: one line says so, the round button brings her back)
    p(v-if="part === 'scene' && level === 'off'" class="stall-hint" data-test="stall-off-hint") {{ ui.offHint }}

    div(v-if="showScene && level !== 'off'" class="stall-block" data-test="stall-house")
      div(class="stall-view")
        div(v-if="house || home" ref="scene" :class="['stall-scene', { 'has-house': house }]" aria-hidden="true")
          img(v-if="house" class="stall-house-img" :src="prependBaseUrl('images/maskottchen/stall.webp')" alt="" draggable="false" @error="house = false")
          img(v-if="home && !walker" :class="['stall-lamb', carrotMeal ? 'is-carrot' : meal ? `is-${meal}` : '']" :src="newPoseUrl(lambPose)" alt="" draggable="false" data-test="stall-lamb")
          //- the carrot at her mouth, eaten up bite by bite
          img(v-if="carrotMeal && bite < 4" :class="['stall-bite', `is-${bite}`]" :src="carrotPic(bite)" alt="" draggable="false" data-test="stall-bite" :data-bite="bite")
        p(v-if="bubble" class="stall-say" role="status" data-test="stall-say") {{ bubble }}
        //- her carrot: small and round at the bottom right of the stall; bright while she is hungry, pale while she is full
        button(
          type="button"
          :class="['stall-carrot', { 'is-hungry': canFeed && hungry && left, 'is-given': !!walker || !!meal, 'is-gone': !walker && !meal && !left, 'is-loose': !(house || home) }]"
          data-test="stall-carrot"
          :aria-label="hungry && left ? ui.wantsEat : ui.giveCarrot"
          :disabled="!canFeed"
          @click="feed"
        )
          img(:src="carrotPic(0)" alt="" draggable="false")
      div(class="stall-where")
        span(:class="['stall-hint', { 'is-hungry': canFeed && hungry && left }]" data-test="stall-state") {{ stateLine }}
        button(type="button" :class="['stall-mute', { 'is-on': home }]" data-test="stall-go" @click="goOrCome") {{ home ? ui.comeOut : ui.goIn }}

    //- on her way home she runs over the whole page
    Teleport(to="body")
      img(
        v-if="walker"
        :class="['stall-walker', { 'is-back': walker.back }]"
        :style="{ left: walker.x + 'px', top: walker.y + 'px', transitionDuration: walker.ms + 'ms' }"
        :src="newPoseUrl(`lauf-${walker.step + 1}`)"
        alt=""
        draggable="false"
        data-test="stall-walker"
      )

    div(v-if="showSettings" class="stall-block")
      span(class="stall-label") {{ ui.level }}
      div(class="stall-seg" role="radiogroup" :aria-label="ui.level")
        button(
          v-for="l in ['active', 'calm', 'off']"
          :key="l"
          type="button"
          role="radio"
          :aria-checked="level === l"
          :class="['stall-opt', { 'is-on': level === l }]"
          :data-test="`stall-${l}`"
          @click="setLevel(l)"
        ) {{ ui.levels[l] }}
      span(class="stall-hint" data-test="stall-level-hint") {{ ui.levelHints[level] }}

    div(v-if="showSettings && level !== 'off'" class="stall-block" data-test="stall-sound")
      span(class="stall-label") {{ ui.volume }}
      div(class="stall-sound")
        button(type="button" :class="['stall-mute', { 'is-on': mute }]" :aria-pressed="mute" data-test="stall-mute" @click="toggleMute") {{ mute ? ui.unmute : ui.mute }}
        input(type="range" class="stall-range" min="0" max="100" step="5" :value="percent" :aria-label="ui.volume" data-test="stall-volume" @input="onSlide" @change="probe")
        span(class="stall-val") {{ mute ? ui.silent : `${percent} %` }}

    div(v-if="showSettings" class="stall-block")
      span(class="stall-label") {{ ui.howTitle }}
      dl(class="stall-how" data-test="stall-how")
        div(v-for="row in ui.how" :key="row[0]" class="stall-row")
          dt {{ row[0] }}
          dd {{ row[1] }}

    //- her settings in a window (the page "Spielen"): the same parts as under `part="settings"`
    Teleport(v-if="part === 'scene'" to="body")
      Transition(name="stall-pop")
        div(v-if="sheet" class="stall-shade" data-test="stall-sheet" @click.self="sheet = false")
          div(class="stall-sheet" role="dialog" aria-modal="true" :aria-label="ui.settingsTitle")
            button(type="button" class="stall-close" data-test="stall-sheet-close" :aria-label="ui.close" @click="sheet = false") ×
            div(class="stall-sheet-scroll")
              LambiStall(part="settings" class="stall-inner")
</template>

<style scoped lang="sass">
.stall
  display: flex
  flex-direction: column
  gap: 16px
  padding: 16px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)

.stall-title
  margin: 0
  font-size: 1.2rem
  font-weight: 800

.stall-top
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  min-height: 32px

// the round button to her settings: the painted gear on a light disc
.stall-gear
  flex: none
  display: grid
  place-items: center
  width: 52px
  height: 52px
  margin: -6px -4px -6px 0
  padding: 7px
  border: 2px solid var(--lk-accent)
  border-radius: 50%
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation

  img
    width: 100%
    height: 100%
    object-fit: contain

  &:active
    transform: scale(0.94)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

// the window with her settings
.stall-shade
  position: fixed
  inset: 0
  z-index: 80
  display: flex
  align-items: center
  justify-content: center
  padding: calc(14px + env(safe-area-inset-top, 0px)) 14px calc(14px + env(safe-area-inset-bottom, 0px))
  background: rgba(8, 16, 26, 0.55)

.stall-sheet
  position: relative
  width: 100%
  max-width: 520px
  border-radius: var(--lk-r-panel)
  background: var(--lk-surface)
  color: var(--lk-text)
  border: 1px solid var(--lk-line)
  box-shadow: 0 20px 50px -14px rgba(0, 0, 0, 0.55)
  overflow: hidden

.stall-sheet-scroll
  max-height: calc(100vh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))
  max-height: calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))
  overflow-y: auto
  overscroll-behavior: contain

// (inside the window the card is the window itself)
.stall-inner
  border: 0
  border-radius: 0
  box-shadow: none
  padding: 20px 18px 22px

  :deep(.stall-title)
    font-size: 1.5rem
    padding-right: 52px

.stall-close
  position: absolute
  top: 10px
  right: 10px
  z-index: 1
  display: grid
  place-items: center
  width: 48px
  height: 48px
  border: 1px solid var(--lk-line)
  border-radius: 50%
  background: var(--lk-surface-2)
  color: var(--lk-text)
  font-size: 1.7rem
  line-height: 1
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.stall-pop-enter-active, .stall-pop-leave-active
  transition: opacity 0.18s ease

  .stall-sheet
    transition: transform 0.18s ease

.stall-pop-enter-from, .stall-pop-leave-to
  opacity: 0

  .stall-sheet
    transform: scale(0.94)

.stall-block
  display: flex
  flex-direction: column
  gap: 8px

.stall-label
  font-weight: 800
  font-size: 0.95rem

.stall-hint
  font-size: 0.88rem
  line-height: 1.35
  color: var(--lk-muted)

.stall-seg
  display: flex
  gap: 4px
  padding: 4px
  border-radius: 28px
  background: var(--lk-surface-2)
  border: 1px solid var(--lk-line)

.stall-opt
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
  font-size: 0.95rem
  line-height: 1.15
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    color: var(--lk-on-accent)

// the little house, and Lamby sitting on the straw in front of it (the picture leaves that place free)
.stall-scene
  position: relative
  display: flex
  justify-content: center
  align-items: flex-end
  min-height: 120px

  &.has-house
    aspect-ratio: 3 / 2
    min-height: 0
    border-radius: 18px
    overflow: hidden

.stall-house-img
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  object-fit: cover

.stall-lamb
  position: relative
  height: 120px
  width: auto

  .has-house &
    position: absolute
    left: 50%
    bottom: 5%
    height: 56%
    transform: translateX(-50%)
    transition: left 1.4s ease-in-out

    // at the hay rack on the wall (right)
    &.is-eat
      left: 64%

// the picture of the stall, with her carrot on it
.stall-view
  position: relative

// the carrot she eats: its lower end at her mouth, it gets shorter towards it
.stall-bite
  position: absolute
  left: 53%
  bottom: 13%
  height: 30%
  width: auto
  transform: rotate(112deg)
  transition: left 0.2s ease
  pointer-events: none

  &.is-1
    left: 50%

  &.is-2
    left: 47%

  &.is-3
    left: 41.5%

.stall-say
  position: absolute
  left: 50%
  top: 8px
  transform: translateX(-50%)
  width: max-content
  max-width: 90%
  margin: 0
  padding: 8px 14px
  border-radius: 16px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)
  font-weight: 800
  text-align: center

.stall-walker
  position: fixed
  z-index: 80
  width: 116px
  height: 116px
  object-fit: contain
  // (left / top say where her feet are)
  transform: translate(-50%, -100%)
  transition-property: left, top
  transition-timing-function: linear
  pointer-events: none
  filter: drop-shadow(0 6px 8px rgba(10, 30, 30, 0.3))

  &.is-back
    transform: translate(-50%, -100%) scaleX(-1)

// her carrot: a small round button at the bottom right of the stall
.stall-carrot
  position: absolute
  right: 10px
  bottom: 10px
  display: grid
  place-items: center
  width: 52px
  height: 52px
  padding: 8px
  border: 2px solid var(--lk-line)
  border-radius: 50%
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation

  // (a fixed size: as a share of the button the tall picture stuck out of the circle)
  img
    width: 30px
    height: 30px
    min-height: 0
    object-fit: contain

  // (no picture of the stall and she is out: the carrot stands alone)
  &.is-loose
    position: static
    margin-left: auto

  &.is-hungry, &.is-given
    border-color: var(--lk-accent)

  &:disabled
    cursor: default

  &:disabled:not(.is-given)
    opacity: 0.55
    box-shadow: none

    img
      filter: grayscale(0.7)

  // (she has had hers: pale until the hour is over; a tap still gets her "thank you")
  &.is-gone
    box-shadow: none

    img
      filter: grayscale(0.8)
      opacity: 0.55

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

@media (prefers-reduced-motion: no-preference)
  .stall-carrot.is-hungry
    animation: stall-carrot-nod 2.4s ease-in-out infinite

@keyframes stall-carrot-nod
  0%, 70%, 100%
    transform: none
  80%
    transform: translateY(-5px) rotate(-8deg)
  90%
    transform: translateY(0) rotate(6deg)

.stall-hint.is-hungry
  font-weight: 700
  color: var(--lk-text)

.stall-where
  display: flex
  align-items: center
  justify-content: space-between
  gap: 10px

.stall-sound
  display: flex
  align-items: center
  gap: 10px

.stall-mute
  flex: none
  min-width: 92px
  min-height: 44px
  padding: 0 14px
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface-2)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    color: var(--lk-on-accent)

.stall-range
  flex: 1
  min-width: 0
  height: 44px
  margin: 0
  accent-color: var(--lk-accent)
  cursor: pointer

.stall-val
  flex: none
  min-width: 3.4em
  text-align: right
  font-weight: 700
  font-size: 0.9rem
  color: var(--lk-muted)

.stall-how
  display: flex
  flex-direction: column
  margin: 0

.stall-row
  padding: 8px 0
  border-top: 1px solid var(--lk-line)

  &:first-child
    border-top: 0
    padding-top: 0

  dt
    font-weight: 700
    font-size: 0.92rem

  dd
    margin: 2px 0 0
    font-size: 0.88rem
    line-height: 1.35
    color: var(--lk-muted)
</style>
