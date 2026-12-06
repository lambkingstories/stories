<script setup lang="ts">
/**
 * Lamby on the map of an adventure while he comes along (`data/lambiAlong.ts`): he stands beside the stage the child is at. Coming back
 * from a finished stage he hops along the beads to the next one, with the light. A tap on him: go on, or "go on alone". He is part of the
 * painted strip, so he moves with the map.
 */
import useTapAway from '@/use/useTapAway'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ALONG_UI, MAP_SAYS, type MapMoment } from '@/data/lambiAlong'
import useLambi from '@/use/useLambi'
import { hushLambi, lambiMouth, lambiTalking, speakLambi } from '@/use/useLambiVoice'
import { toLang } from '@/utils/lambiBrain'
import { newPoseUrl, oldPoseOf, oldPoseUrl, speakingPose, type NewPose } from '@/utils/lambyPoses'
import type { MapSpot } from '@/types/adventure'

const props = defineProps<{
  /** The stage he stands at (the next one to play, or the exam). */
  spot: MapSpot
  /** Coming back from a stage finished just now: where it is, and the beads of the way from it. */
  from?: MapSpot | null
  way?: [number, number][]
  /** The light has started to run along the way. */
  go?: boolean
  /** Width of the painted map divided by its height. */
  aspect: number
  moment: MapMoment
}>()
const emit = defineEmits<{ open: [] }>()

const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambi()
const lang = computed(() => toLang(String(locale.value)))
const ui = computed(() => ALONG_UI[lang.value])

/** Beside the ring of a stage: left of it, at the left edge of the map right of it. */
const beside = (s: MapSpot): [number, number] => {
  const left = s.x - s.d * 0.62
  return [left < 0.015 ? s.x + s.d * 0.62 : left, Math.min(0.97, s.y + s.d * props.aspect * 0.42)]
}

const at = ref<[number, number]>(beside(props.from ?? props.spot))
const hopping = ref(false)
const pose = ref<NewPose>('sitzen')
const talk = ref('')
const asks = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []
const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))
let closer: ReturnType<typeof setTimeout> | undefined

/** The bubble stays on the screen: the map may stand so that he is near an edge. */
const bubble = ref<HTMLElement | null>(null)
const shift = ref(0)
function keepOnScreen() {
  const el = bubble.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const left = r.left - shift.value
  const right = r.right - shift.value
  shift.value = Math.round(left < 8 ? 8 - left : right > window.innerWidth - 8 ? window.innerWidth - 8 - right : 0)
}

function close() {
  clearTimeout(closer)
  hushLambi()
  talk.value = ''
  asks.value = false
  pose.value = 'sitzen'
}
function say(withButtons: boolean) {
  close()
  const line = MAP_SAYS[props.moment][lang.value]
  const heard = speakLambi([line], lang.value)
  talk.value = line
  asks.value = withButtons
  pose.value = 'winken'
  closer = setTimeout(close, Math.max(withButtons ? 12000 : 5000, heard ? heard + 600 : 0))
  shift.value = 0
  void nextTick(keepOnScreen)
  // (and once more when the map has finished sliding)
  later(keepOnScreen, 700)
  later(keepOnScreen, 2000)
}
// a short tap somewhere else on the map: his words go away
useTapAway(
  () => !!talk.value,
  () => close(),
  (target) => !!target.closest('[data-test="lambi-path"], .lp')
)
function tap() {
  if (asks.value) close()
  else say(true)
}

/** From the finished stage over the beads to the next one, one hop after the other. */
function hopAlong() {
  const way = props.way ?? []
  const stops: [number, number][] = way.filter((_, i) => i % 3 === 2)
  stops.push(beside(props.spot))
  hopping.value = true
  const each = Math.max(230, Math.min(520, 2400 / stops.length))
  stops.forEach((p, i) => later(() => (at.value = p), 250 + i * each))
  later(() => {
    hopping.value = false
    say(false)
  }, 250 + stops.length * each + 200)
}

let walked = false
watch(
  () => props.go,
  (go) => {
    if (go && props.from && !walked) {
      walked = true
      close()
      hopAlong()
    }
  }
)
onMounted(() => {
  if (!props.from) later(() => say(false), 700)
  else if (props.go) {
    walked = true
    hopAlong()
  }
})
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  clearTimeout(closer)
  hushLambi()
})

const broken = ref<Record<string, boolean>>({})
const picture = (p: NewPose) => (broken.value[p] ? oldPoseUrl(oldPoseOf(p)) : newPoseUrl(p))
const shownPose = computed<NewPose>(() => {
  const now: NewPose = hopping.value ? 'freuen' : pose.value
  return lambiTalking.value ? (speakingPose(now, lambiMouth.value) ?? now) : now
})
/** Near the top of the map the bubble hangs below him. */
const below = computed(() => at.value[1] < 0.42)
const style = computed(() => ({ '--fx': String(at.value[0]), '--fy': String(at.value[1]) }))

function alone() {
  close()
  lambi.setAlong(false)
}
</script>

<template lang="pug">
  div(class="lp" :class="{ 'is-hopping': hopping, 'is-below': below, 'is-start': at[0] < 0.06 }" :style="style" data-test="lambi-path")
    button(type="button" class="lp-lamb" :aria-label="ui.name" data-test="lambi-path-body" @click="tap")
      img(:src="picture(shownPose)" alt="" draggable="false" @error="broken[shownPose] = true")
    div(v-if="talk" ref="bubble" class="lp-bubble" :style="{ marginLeft: `${shift}px` }" role="status")
      p(class="lp-text") {{ talk }}
      div(v-if="asks" class="lp-row")
        button(type="button" class="lp-btn lp-btn--main" data-test="path-go" @click="close(); emit('open')") {{ ui.go }}
        button(type="button" class="lp-btn" data-test="path-alone" @click="alone") {{ ui.alone }}
</template>

<style scoped lang="sass">
.lp
  --lp-size: 84px
  position: absolute
  z-index: 3
  left: calc(var(--w) * var(--fx))
  top: calc(var(--h) * var(--fy))
  width: var(--lp-size)
  height: var(--lp-size)
  // his feet are at the point
  transform: translate(-50%, -100%)
  pointer-events: none

  &.is-hopping
    transition: left 240ms linear, top 240ms linear

@media (min-width: 600px) and (min-height: 600px)
  .lp
    --lp-size: 108px

.lp-lamb
  display: block
  width: 100%
  height: 100%
  padding: 0
  border: 0
  background: transparent
  pointer-events: auto
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  -webkit-touch-callout: none

  img
    display: block
    width: 100%
    height: 100%
    object-fit: contain
    object-position: 50% 100%
    filter: drop-shadow(0 4px 4px rgba(30, 24, 10, 0.45))

.is-hopping .lp-lamb img
  animation: lp-hop 0.34s ease-out infinite

.lp-bubble
  position: absolute
  bottom: calc(100% + 6px)
  left: 50%
  transform: translateX(-50%)
  width: max-content
  max-width: min(230px, 72vw)
  box-sizing: border-box
  padding: 9px 12px
  border: 2px solid #1f3a5f
  border-radius: 16px
  background: #fffdf6
  color: #1f2a3a
  box-shadow: 0 8px 22px rgba(20, 24, 32, 0.28)
  pointer-events: auto

  .is-below &
    bottom: auto
    top: calc(100% + 6px)

  // at the left end of the map the bubble grows to the right
  .is-start &
    left: 0
    transform: none

.lp-text
  margin: 0
  font-weight: 700
  font-size: 1rem
  line-height: 1.35

.lp-row
  display: flex
  flex-direction: column
  gap: 8px
  margin-top: 9px

.lp-btn
  min-height: 46px
  padding: 0 14px
  border: 2px solid #1f3a5f
  border-radius: 999px
  background: #fffdf6
  color: #1f3a5f
  font-family: inherit
  font-weight: 800
  font-size: 0.95rem
  cursor: pointer

.lp-btn--main
  background: #1f3a5f
  color: #fff

@keyframes lp-hop
  0%, 100%
    transform: translateY(0)
  45%
    transform: translateY(-16px)

@media (prefers-reduced-motion: reduce)
  .lp.is-hopping
    transition: none

  .is-hopping .lp-lamb img
    animation: none
</style>
