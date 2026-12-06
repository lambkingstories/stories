<script setup lang="ts">
/**
 * "Lamby's stall" in the settings (Anton 3.12.2026): how busy he is (active, less active, not there), how loud he speaks or whether he is mute, and in a few
 * words how he is used. His loudness is his own; as long as nobody has touched it he is as loud as the reading voice.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambi from '@/use/useLambi'
import useLambiNeeds from '@/use/useLambiNeeds'
import { hushLambi, lambiMouth, lambiTalking, lambiVolume, soundIsOn, speakLambi, turnSoundOff, turnSoundOn } from '@/use/useLambiVoice'
import { CORNER_UI } from '@/data/lambiControls'
import { STALL_UI } from '@/data/lambiStall'
import { toLang } from '@/utils/lambiBrain'
import { prependBaseUrl } from '@/utils/function'
import { newPoseUrl, speakingPose } from '@/utils/lambyPoses'

/**
 * `part`: the whole stall (default), only the painted stall with the feeding (the page "Spielen", Lamby's own place), or only her settings ("Me").
 */
const props = withDefaults(defineProps<{ part?: 'all' | 'scene' | 'settings' }>(), { part: 'all' })
const showScene = computed(() => props.part !== 'settings')
const showSettings = computed(() => props.part !== 'scene')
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
watch(meal, (m) => {
  clearInterval(munchTimer)
  munch.value = 0
  if (m) munchTimer = setInterval(() => (munch.value = (munch.value + 1) % 2), 480)
}, { immediate: true })
onBeforeUnmount(() => {
  clearInterval(munchTimer)
  clearTimeout(comingTimer)
})
const lambPose = computed(() => (meal.value ? (`essen-${munch.value + 1}` as const) : lambiTalking.value ? (speakingPose('sitzen', lambiMouth.value) ?? 'sitzen') : 'sitzen'))

// feeding: she is hungry once an hour; then the small round carrot at the bottom right of her stall is bright and the child can tap it (if nobody
// does, she goes to the stall by herself after a while). Anton 6.12.2026: no row of food buttons, one small carrot is enough.
const now = ref(Date.now())
let clock: ReturnType<typeof setInterval> | undefined
onMounted(() => (clock = setInterval(() => (now.value = Date.now()), 20000)))
onBeforeUnmount(() => clearInterval(clock))
const hungry = computed(() => needs.wants(now.value).eat)
// the child has fed her and she is on her way (shown at once, so that it does not look as if nothing happened)
const coming = ref(false)
let comingTimer: ReturnType<typeof setTimeout> | undefined
watch(() => needs.busy.value, (b) => {
  if (b) coming.value = false
})
const canFeed = computed(() => hungry.value && !needs.busy.value && !coming.value)
function feed() {
  if (!canFeed.value) return
  needs.feed()
  now.value = Date.now()
  coming.value = true
  clearTimeout(comingTimer)
  comingTimer = setTimeout(() => (coming.value = false), 15000)
}
/** One line below the picture: what she does, or that she is hungry. */
const stateLine = computed(() => (meal.value ? ui.value.eating : coming.value ? ui.value.coming : hungry.value ? ui.value.wantsEat : home.value ? ui.value.inside : ui.value.outside))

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
  //- (the stall alone, on the page "Spielen", is not shown while Lamby is switched off: it would be an empty card)
  section(v-if="showSettings || level !== 'off'" class="stall" data-test="lambi-stall" aria-labelledby="stall-title")
    h3(id="stall-title" class="stall-title") {{ part === 'settings' ? ui.settingsTitle : ui.title }}

    div(v-if="showScene && level !== 'off'" class="stall-block" data-test="stall-house")
      div(class="stall-view")
        div(v-if="house || home" :class="['stall-scene', { 'has-house': house }]" aria-hidden="true")
          img(v-if="house" class="stall-house-img" :src="prependBaseUrl('images/maskottchen/stall.webp')" alt="" draggable="false" @error="house = false")
          img(v-if="home" :class="['stall-lamb', meal ? `is-${meal}` : '']" :src="newPoseUrl(lambPose)" alt="" draggable="false" data-test="stall-lamb")
        //- her carrot: small and round at the bottom right of the stall; bright while she is hungry, pale while she is full
        button(
          type="button"
          :class="['stall-carrot', { 'is-hungry': canFeed, 'is-given': coming || !!meal, 'is-loose': !(house || home) }]"
          data-test="stall-carrot"
          :aria-label="hungry ? ui.wantsEat : ui.satisfied"
          :disabled="!canFeed"
          @click="feed"
        )
          img(:src="prependBaseUrl('images/maskottchen/futter/karotte.webp')" alt="" draggable="false")
      div(class="stall-where")
        span(:class="['stall-hint', { 'is-hungry': canFeed }]" data-test="stall-state") {{ stateLine }}
        button(type="button" :class="['stall-mute', { 'is-on': home }]" data-test="stall-go" @click="goOrCome") {{ home ? ui.comeOut : ui.goIn }}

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

  img
    width: 100%
    height: 100%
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
