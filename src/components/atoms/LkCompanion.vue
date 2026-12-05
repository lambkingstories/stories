<script setup lang="ts">
/**
 * Lambi, the companion lamb of the app: one picture per place, in the pose that fits it. The pictures are made as separate
 * files (transparent WebP in `public/images/maskottchen/<pose>.webp`, the lamb standing or sitting at the bottom edge of the file)
 * and are never cut out of mockups. While a file does not exist the lamb is simply not shown (no broken picture).
 * The poses: blick (looks over the rim of a window), winken (waves), sitzen (sits on the rim of a card), lesen (reads),
 * stift (holds a pencil), buch (holds the Bible), kompass (with a compass), leer (shrugs, empty state), offline (no net).
 *
 * He is alive: he breathes, and now and then he hops, tilts his head or wiggles (only while the page is in front, and never for
 * a child who has asked the phone for less movement). A tap makes him jump and say a short line in a speech bubble (see
 * `lambiLines.ts`). `still` keeps him quiet (windows of the parents, questions).
 */
import useTapAway from '@/use/useTapAway'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { lambiLine } from '@/data/lambiLines'
import useLambi from '@/use/useLambi'
import { prependBaseUrl } from '@/utils/function'
import { hasNewPose, newPoseOf, newPoseUrl, probeNewPose } from '@/utils/lambyPoses'

export type CompanionPose = 'blick' | 'winken' | 'sitzen' | 'lesen' | 'stift' | 'buch' | 'kompass' | 'leer' | 'offline'

const props = withDefaults(defineProps<{ pose?: CompanionPose; size?: number; flip?: boolean; still?: boolean }>(), {
  pose: 'blick',
  size: 84,
  flip: false,
  still: false
})

const { locale } = useI18n({ useScope: 'global' })

// The one lamb of the whole app (`LambiGuide`) lives on this screen: the little lamb of the page then leaves its place free (he sits there when he is at home),
// so that there is only one Lambi. Windows of the parents (`still`) and screens without him keep their picture.
const lambi = useLambi()
const asSpot = computed(() => lambi.here.value && !props.still)
const spotEl = ref<HTMLElement | null>(null)
const spotKey = Symbol('lambi-spot')
watch(
  [asSpot, spotEl, () => props.pose] as const,
  ([on, el, p]) => {
    if (on && el) lambi.spots.set(spotKey, { el, pose: p })
    else lambi.spots.delete(spotKey)
  },
  { flush: 'post', immediate: true }
)

// the new picture of the pose (without the Bible) where it exists; until then the old one
const poseVersion = ref(0)
const newExists = computed(() => (poseVersion.value, hasNewPose(newPoseOf(props.pose)) === true))
watch(
  () => props.pose,
  (p) => probeNewPose(newPoseOf(p), () => poseVersion.value++),
  { immediate: true }
)
const poseSrc = computed(() => (newExists.value ? newPoseUrl(newPoseOf(props.pose)) : prependBaseUrl(`images/maskottchen/${props.pose}.webp`)))

const missing = ref(false)
// an old memory of the app may hold the page instead of the picture: one more try with a new address
const tries = ref(0)
function failed() {
  if (tries.value === 0) tries.value = 1
  else missing.value = true
}

const root = ref<HTMLElement | null>(null)
// a short tap somewhere else: the words go away
useTapAway(
  () => !!line.value,
  () => (line.value = ''),
  (target) => !!root.value?.contains(target)
)
/** What he does right now besides breathing: `hop`, `tilt`, `wiggle` (by himself) or `bounce` (after a tap). */
const act = ref<'' | 'hop' | 'tilt' | 'wiggle' | 'bounce'>('')
const line = ref('')
const bubbleBelow = ref(false)
const bubbleEl = ref<HTMLElement | null>(null)
const bubbleStyle = ref<Record<string, string>>({})
/** The bubble is placed by measure, wholly on the screen (never cut off at an edge or hidden behind the tab bar; Anton 3.12.2026). */
async function fitBubble() {
  await nextTick()
  const el = bubbleEl.value
  const r = ((el?.offsetParent as HTMLElement | null) ?? root.value)?.getBoundingClientRect()
  if (!el || !r) return
  const w = el.offsetWidth || 200
  const h = el.offsetHeight || 80
  const mid = r.left + r.width / 2
  const roomAbove = r.top - 12 - 44
  const roomBelow = window.innerHeight - 96 - r.bottom - 12
  const below = roomAbove < h && roomBelow > roomAbove
  const left = Math.max(8, Math.min(window.innerWidth - 8 - w, mid - w / 2))
  const top = Math.max(44, Math.min(window.innerHeight - 96 - h, below ? r.bottom + 10 : r.top - 10 - h))
  bubbleBelow.value = below
  bubbleStyle.value = {
    left: `${Math.round(left - r.left)}px`,
    top: `${Math.round(top - r.top)}px`,
    '--tail': `${Math.round(Math.max(18, Math.min(w - 18, mid - left)))}px`
  }
}
let actTimer: ReturnType<typeof setTimeout> | undefined
let idleTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined

const calm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function play(kind: 'hop' | 'tilt' | 'wiggle' | 'bounce', ms: number) {
  act.value = ''
  // one frame without the class, so that the same movement can run twice in a row
  requestAnimationFrame(() => {
    act.value = kind
    clearTimeout(actTimer)
    actTimer = setTimeout(() => (act.value = ''), ms)
  })
}

/** Every few seconds he does something small by himself (not while the page is in the background). */
function scheduleIdle() {
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (document.visibilityState === 'visible' && !line.value && !missing.value) {
      const pick = (['hop', 'tilt', 'wiggle'] as const)[Math.floor(Math.random() * 3)]!
      play(pick, pick === 'tilt' ? 1200 : 900)
    }
    scheduleIdle()
  }, 6500 + Math.random() * 8000)
}

onMounted(() => {
  if (props.still || calm() || asSpot.value) return
  idleTimer = setTimeout(scheduleIdle, 1500 + Math.random() * 3000)
})
onBeforeUnmount(() => {
  lambi.spots.delete(spotKey)
  clearTimeout(actTimer)
  clearTimeout(idleTimer)
  clearTimeout(hideTimer)
})

function tap() {
  if (props.still || missing.value || asSpot.value) return
  if (!calm()) play('bounce', 650)
  line.value = lambiLine(String(locale.value), props.pose, line.value)
  void fitBubble()
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => (line.value = ''), 3800)
}

const imgStyle = computed(() => ({ height: props.size + 'px' }))
</script>

<template lang="pug">
  span(
    v-show="!missing"
    ref="root"
    class="lambi"
    :class="{ 'is-alive': !still && !asSpot }"
    aria-hidden="true"
    @click.stop="tap"
  )
    //- the place of the lamb on this page: empty, as big as he is (the one Lambi of the app sits here when he is at home)
    span(v-if="asSpot" ref="spotEl" class="lambi-spot" :style="{ height: size + 'px', width: Math.round(size * 0.9) + 'px' }")
    span(v-else class="lambi-anchor")
      span(class="lambi-flip" :class="{ flip }")
        img(
          class="companion lambi-img"
          :class="act"
          :src="poseSrc + (tries ? `?r=${tries}` : '')"
          alt=""
          draggable="false"
          decoding="async"
          :style="imgStyle"
          @error="failed"
        )
      span(v-if="line" ref="bubbleEl" class="lambi-bubble" :class="{ below: bubbleBelow }" :style="bubbleStyle" role="status") {{ line }}
</template>

<style scoped lang="sass">
// the root takes the place the page gives it (the pages put the lamb with their own classes); `:where` keeps these few rules weaker than theirs
:where(.lambi)
  display: block
  width: fit-content

.lambi
  -webkit-user-select: none
  user-select: none
  -webkit-tap-highlight-color: transparent

  &.is-alive
    cursor: pointer

.lambi-anchor
  position: relative
  display: block

.lambi-spot
  display: block
  pointer-events: none

.lambi-flip
  display: block

  &.flip
    transform: scaleX(-1)

.companion
  display: block
  width: auto
  -webkit-user-select: none
  user-select: none

// he is only a picture, so he moves as one: from the feet, a little taller when he breathes in
.lambi-img
  transform-origin: 50% 100%
  pointer-events: none

.is-alive .lambi-img
  animation: lambi-breathe 4.2s ease-in-out infinite

  &.hop
    animation: lambi-hop 0.9s ease-out

  &.tilt
    animation: lambi-tilt 1.2s ease-in-out

  &.wiggle
    animation: lambi-wiggle 0.9s ease-in-out

  &.bounce
    animation: lambi-bounce 0.65s cubic-bezier(0.3, 0.7, 0.4, 1)

.lambi-bubble
  position: absolute
  left: 0
  top: 0
  z-index: 40
  width: max-content
  max-width: 200px
  box-sizing: border-box
  padding: 9px 13px
  border-radius: 16px
  background: #fffdf6
  border: 2px solid #1f3a5f
  color: #1f2a3a
  font-weight: 700
  font-size: 0.95rem
  line-height: 1.25
  text-align: center
  box-shadow: 0 4px 14px rgba(20, 24, 32, 0.22)
  pointer-events: none
  animation: lambi-fade 0.22s ease-out

  // the little tail that points at him
  &::after
    content: ''
    position: absolute
    top: 100%
    left: var(--tail, 50%)
    width: 12px
    height: 12px
    margin-top: -7px
    margin-left: -6px
    transform: rotate(45deg)
    background: #fffdf6
    border-right: 2px solid #1f3a5f
    border-bottom: 2px solid #1f3a5f

  &.below::after
    top: auto
    bottom: 100%
    margin-top: 0
    margin-bottom: -7px
    transform: rotate(225deg)

@keyframes lambi-breathe
  0%, 100%
    transform: scale(1, 1)
  50%
    transform: scale(1.012, 1.03)

@keyframes lambi-hop
  0%, 100%
    transform: translateY(0) scale(1, 1)
  18%
    transform: translateY(0) scale(1.05, 0.93)
  45%
    transform: translateY(-14px) scale(0.97, 1.05)
  70%
    transform: translateY(0) scale(1.05, 0.94)
  85%
    transform: translateY(-4px) scale(1, 1)

@keyframes lambi-tilt
  0%, 100%
    transform: rotate(0)
  30%
    transform: rotate(-5deg)
  65%
    transform: rotate(4deg)

@keyframes lambi-wiggle
  0%, 100%
    transform: rotate(0) translateX(0)
  20%
    transform: rotate(-3deg) translateX(-2px)
  40%
    transform: rotate(3deg) translateX(2px)
  60%
    transform: rotate(-2deg) translateX(-1px)
  80%
    transform: rotate(2deg) translateX(1px)

@keyframes lambi-bounce
  0%
    transform: scale(1, 1)
  20%
    transform: scale(1.1, 0.88)
  50%
    transform: translateY(-20px) scale(0.95, 1.08)
  80%
    transform: translateY(0) scale(1.06, 0.95)
  100%
    transform: scale(1, 1)

@keyframes lambi-fade
  from
    opacity: 0
  to
    opacity: 1

@media (prefers-reduced-motion: reduce)
  .is-alive .lambi-img
    animation: none

  .lambi-bubble
    animation: none
</style>
