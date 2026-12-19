<script setup lang="ts">
/**
 * Carry the bowls over (Ezra 1,6-8.11): the gold and silver bowls stand as a tower on the table in the court of the palace and are to go onto the cart. The child carries only the top bowl of a place to another
 * place (a tap on the place lifts its top bowl and gives it a ring, a tap on another place puts it there); a big bowl may never lie on a small one (it would crush the small one): the bowl springs back,
 * a cross, "The big bowl does not fit on the small one.", a mistake. A chest stands in the middle as a place in between. Nothing breaks, nothing falls, nobody can get stuck, and there is no clock.
 * Round 1: three bowls on the table (seven moves), round 2: four bowls spread over the three places (ten moves). A bowl counts when it lies at its final place on the cart (with all the bigger bowls under it).
 * The three columns of the field are the finger targets (a bowl never is one: the bowls do not take taps, and a lifted bowl stays inside its column). "One move back" and "Start again" cost nothing.
 * "Help me" appears after fifteen seconds without a tap and lets the place shine whose top bowl is to go next (when that bowl is lifted: the place it is to go to); it costs nothing.
 * Keyboard: Tab goes from place to place, the arrow keys too, Enter or Space lifts and sets. Less motion: nothing pulses and nothing glides. Stars: `vesselStars(mistakes)`.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdvButton from '@/components/atoms/AdvButton.vue'
import GameImage from '@/components/atoms/GameImage.vue'
import GameMark from '@/components/atoms/GameMark.vue'
import GameDone from '@/components/molecules/games/GameDone.vue'
import useTimers from '@/use/useTimers'
import useSfx from '@/use/useSfx'
import useTaskProgress from '@/use/useTaskProgress'
import { vesselStars } from '@/utils/heimkehrGames'
import { VESSEL_BOWL_RATIO, VESSEL_BOWL_SHARE, VESSEL_LIFT, VESSEL_NEST, vesselCanMove, vesselClone, vesselDone, vesselHint, vesselMove, vesselPlaced } from '@/utils/heimkehrNeu'
import type { VesselMoveGame, VesselPlace, VesselStacks } from '@/utils/heimkehrNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: VesselMoveGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: every bowl of both rounds (3 + 4)
progress.setGoal(props.game.rounds.reduce((n, r) => n + r.size, 0))

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ratio = computed(() => props.game.ratio ?? 1.5)

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
const stacks = ref<VesselStacks>(vesselClone(props.game.rounds[0]!.stacks))
const history = ref<VesselStacks[]>([])
const lifted = ref<VesselPlace | null>(null)
const mistakes = ref(0)
const counted = ref<string[]>([])
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const lit = ref(false)
const message = ref('')
const markAt = ref<{ place: VesselPlace; kind: 'good' | 'bad' } | null>(null)
const wobble = ref<VesselPlace | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let markSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const size = computed(() => current.value.size)
const goal = computed(() => current.value.goal)
const stars = computed(() => vesselStars(mistakes.value))
const placed = computed(() => vesselPlaced(stacks.value, goal.value, size.value).length)
const hinted = computed(() => (helping.value && phase.value === 'play' ? vesselHint(stacks.value, goal.value, size.value) : null))
/** The place that shines: the place to go to when the hinted bowl is lifted, else the place the next bowl comes from. */
const shineAt = computed<VesselPlace | null>(() => {
  const h = hinted.value
  if (!h) return null
  return lifted.value === h[0] ? h[1] : h[0]
})
const countText = computed(() => t('app.adventure.vesselMoveCount', { n: placed.value, total: size.value }))
const PLACES = [0, 1, 2] as const

function say(text: string, ms = 3200) {
  const id = ++messageSeq
  message.value = text
  if (ms > 0)
    later(() => {
      if (messageSeq === id) message.value = ''
    }, ms)
}
function touched() {
  idle.value = 0
  helping.value = false
}
function tickIdle() {
  if (finished.value) return
  later(tickIdle, 1000)
  if (phase.value === 'play') idle.value++
}
later(tickIdle, 1000)

function flash(place: VesselPlace, kind: 'good' | 'bad') {
  const id = ++markSeq
  markAt.value = { place, kind }
  if (kind === 'bad') wobble.value = place
  later(() => {
    if (markSeq === id) {
      markAt.value = null
      wobble.value = null
    }
  }, 1200)
}

function countPlaced() {
  for (const b of vesselPlaced(stacks.value, goal.value, size.value)) {
    const key = `${round.value}:${b}`
    if (!counted.value.includes(key)) {
      counted.value = [...counted.value, key]
      progress.mark()
    }
  }
}

function tapPlace(p: VesselPlace) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  if (lifted.value === null) {
    if (stacks.value[p].length === 0) {
      say(t('app.adventure.vesselMoveNothing'), 2400)
      return
    }
    lifted.value = p
    play('tap')
    say(t('app.adventure.vesselMoveLifted'), 0)
    return
  }
  const from = lifted.value
  if (from === p) {
    lifted.value = null
    play('tap')
    say('', 1)
    return
  }
  lifted.value = null
  if (!vesselCanMove(stacks.value, from, p)) {
    mistakes.value++
    play('wrong')
    flash(p, 'bad')
    say(t('app.adventure.vesselMoveBad'))
    return
  }
  history.value = [...history.value, vesselClone(stacks.value)]
  stacks.value = vesselMove(stacks.value, from, p)!
  play('snap')
  flash(p, 'good')
  countPlaced()
  if (vesselDone(stacks.value, goal.value, size.value)) return endRound()
  say(t('app.adventure.vesselMoveOk'), 1500)
}

function endRound() {
  phase.value = 'between'
  lit.value = true
  play('star')
  say(t('app.adventure.vesselMoveRoundDone'), 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    stacks.value = vesselClone(props.game.rounds[round.value]!.stacks)
    history.value = []
    lifted.value = null
    lit.value = false
    markAt.value = null
    phase.value = 'play'
    say('', 1)
  }, 3400)
}
function undo() {
  if (phase.value !== 'play' || history.value.length === 0) return
  touched()
  stacks.value = history.value[history.value.length - 1]!
  history.value = history.value.slice(0, -1)
  lifted.value = null
  say('', 1)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  stacks.value = vesselClone(current.value.stacks)
  history.value = []
  lifted.value = null
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  const h = vesselHint(stacks.value, goal.value, size.value)
  if (h && lifted.value !== null && lifted.value !== h[0]) lifted.value = null // put the other bowl down first
  helping.value = true
  say(t('app.adventure.vesselMoveHelpGo'), 4200)
}

/** The arrow keys go from place to place. */
function arrow(p: number, d: number) {
  const n = p + d
  if (n < 0 || n > 2) return
  ;(fieldEl.value?.querySelector(`[data-place="${n}"]`) as HTMLElement | null)?.focus()
}

// ---- looks (percent of the field)
const L = computed(() => props.game.layout)
const placeKeys = ['table', 'chest', 'cart'] as const
const PLACE_RATIO = [340 / 600, 340 / 600, 380 / 640]
const placeStyle = (p: number) => {
  const w = L.value.placeW
  const h = w * PLACE_RATIO[p]! * ratio.value
  return { left: `${L.value.at[p]! - w / 2}%`, width: `${w}%`, top: `${L.value.placeBottom - h}%` }
}
const bowlW = (s: number) => L.value.stackW * VESSEL_BOWL_SHARE[s - 1 + (4 - size.value)]!
const bowlH = (s: number) => bowlW(s) * VESSEL_BOWL_RATIO * ratio.value
/** The top of bowl number `i` (from the bottom) of the stack of place `p`: a bowl sits in the one below, a third of its own height higher. */
function bowlTop(p: number, i: number): number {
  const a = stacks.value[p]!
  let bottom = L.value.surface[p]!
  for (let k = 1; k <= i; k++) bottom -= bowlH(a[k]!) * VESSEL_NEST
  return bottom - bowlH(a[i]!)
}
const bowlStyle = (p: number, i: number) => {
  const s = stacks.value[p]![i]!
  const isTop = i === stacks.value[p]!.length - 1
  const up = isTop && lifted.value === p ? VESSEL_LIFT : 0
  return { left: `${L.value.at[p]! - bowlW(s) / 2}%`, width: `${bowlW(s)}%`, top: `${bowlTop(p, i) - up}%`, zIndex: i + 2 }
}
const BOWL_COLOUR = ['#c9ced6', '#dcb24a', '#c9ced6', '#dcb24a']
const placePicture = (p: number): string => props.game.places[placeKeys[p]!]
const placeColour = (p: number): string => ['#b9936a', '#a98258', '#9c7a52'][p]!
const isLifted = (p: number, i: number): boolean => lifted.value === p && i === stacks.value[p]!.length - 1
/** The picture and the colour of a bowl by its size from the biggest down (round 1 uses the three biggest). */
const bowlIndex = (s: number) => s - 1 + (4 - size.value)
const bowlPicture = (s: number): string => props.game.bowls[bowlIndex(s)]!
const bowlColour = (s: number): string => BOWL_COLOUR[bowlIndex(s)]!
const bowlName = (s: number) => {
  if (size.value === 3) return t(['app.adventure.vesselMoveBowl3Small', 'app.adventure.vesselMoveBowl3Mid', 'app.adventure.vesselMoveBowl3Big'][s - 1]!)
  return t(`app.adventure.vesselMoveBowl4S${s}`)
}
const placeName = (p: number) => t(['app.adventure.vesselMoveNameTable', 'app.adventure.vesselMoveNameChest', 'app.adventure.vesselMoveNameCart'][p]!)
const placeLabel = (p: number) => {
  const a = stacks.value[p]!
  if (a.length === 0) return t('app.adventure.vesselMovePlaceEmpty', { place: placeName(p) })
  return t('app.adventure.vesselMovePlaceFull', { place: placeName(p), n: a.length, top: bowlName(a[a.length - 1]!) })
}
const glowStyle = computed(() => ({ left: `${L.value.at[goal.value] - L.value.placeW / 2}%`, width: `${L.value.placeW}%`, top: `${L.value.surface[goal.value]! - 24}%`, height: '30%' }))
</script>

<template lang="pug">
  div(class="gm" :class="{ still }")
    template(v-if="!finished")
      p(v-if="game.rounds.length > 1" class="gm-round") {{ t('app.adventure.gameRound', { n: round + 1, total: game.rounds.length }) }}
      p(class="gm-hint") {{ current.hint }}
      div(class="gm-wrap")
        div(
          ref="fieldEl"
          class="gm-field"
          :style="{ backgroundImage: `url(${src(game.background)})`, aspectRatio: String(ratio) }"
          role="group"
          :aria-label="t('app.adventure.vesselMoveField')"
        )
          span(v-for="p in PLACES" :key="`pl${p}`" class="gm-place-pic" :style="placeStyle(p)" aria-hidden="true")
            GameImage(:src="placePicture(p)" :ratio="p === 2 ? 640 / 380 : 600 / 340" :colour="placeColour(p)" :label="placeKeys[p]")
          template(v-for="p in PLACES" :key="`st${p}`")
            span(
              v-for="(s, i) in stacks[p]"
              :key="`b${round}-${s}`"
              class="gm-bowl"
              :class="{ up: isLifted(p, i) }"
              :style="bowlStyle(p, i)"
              aria-hidden="true"
            )
              GameImage(:src="bowlPicture(s)" :ratio="1 / VESSEL_BOWL_RATIO" :colour="bowlColour(s)" :label="`becken-${bowlIndex(s) + 1}`")
          span(v-if="lit" class="gm-glow" :style="glowStyle" aria-hidden="true")
          button(
            v-for="p in PLACES"
            :key="`col${p}`"
            type="button"
            class="gm-col"
            :class="{ shine: shineAt === p, wobble: wobble === p, sel: lifted === p }"
            :data-place="p"
            :style="{ left: `${p * 33.34}%`, width: '33.33%' }"
            :aria-label="placeLabel(p)"
            :aria-pressed="lifted === p"
            :disabled="phase !== 'play'"
            @click="tapPlace(p)"
            @keydown.left.prevent="arrow(p, -1)"
            @keydown.right.prevent="arrow(p, 1)"
          )
            span(class="gm-name" aria-hidden="true") {{ placeName(p) }}
            span(v-if="markAt && markAt.place === p" class="gm-mark" aria-hidden="true")
              GameMark(:kind="markAt.kind")
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="history.length === 0 || phase !== 'play'" @click="undo") {{ t('app.adventure.vesselMoveBack') }}
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.vesselMoveAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.vesselMoveHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.vesselMoveDone')" @next="emit('done', stars)")
</template>

<style scoped lang="sass">
.gm
  display: flex
  flex-direction: column
  gap: 10px
  padding: 8px 4px 12px
  border-radius: 18px
  border: 3px solid #d4a83e
  background: #e8dcb8
  box-shadow: inset 0 0 18px rgba(90, 60, 20, 0.25)
  user-select: none
  -webkit-user-select: none

.gm-round, .gm-count
  margin: 0
  align-self: center
  padding: 1px 12px
  border-radius: 999px
  background: rgba(255, 246, 220, 0.94)
  font-weight: 800
  font-size: 1rem
  color: #5f4f35

.gm-round
  letter-spacing: 0.06em
  text-transform: uppercase

.gm-hint
  margin: 0
  text-align: center
  font-weight: 700
  font-size: 1rem
  color: #5f4f35

.gm-wrap
  position: relative

.gm-field
  position: relative
  width: 100%
  max-width: 330px
  margin: 0 auto
  overflow: hidden
  border-radius: 14px
  border: 3px solid #d4a83e
  background-color: #cdbf9c
  background-size: cover
  background-position: center

// the pictures only lie there: the finger targets are the three columns above them
.gm-place-pic, .gm-bowl, .gm-glow
  position: absolute
  display: block
  pointer-events: none

.gm-bowl
  transition: top 260ms ease

  &.up
    filter: drop-shadow(0 0 5px #ffe28a) drop-shadow(0 0 2px #8a5a14)
    outline: 3px solid #6b4a1c
    outline-offset: 1px
    border-radius: 40%

.gm-glow
  border-radius: 50%
  background: radial-gradient(ellipse at center, rgba(255, 245, 190, 0.85), rgba(255, 245, 190, 0) 70%)
  animation: gm-fade 1500ms ease-out both

.gm-col
  position: absolute
  top: 0
  bottom: 0
  z-index: 20
  box-sizing: border-box
  display: block
  min-width: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 12px
  background: transparent
  cursor: pointer
  font-family: inherit

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: -3px

  &.sel
    border-color: rgba(107, 74, 28, 0.85)
    border-style: dashed

  &:disabled
    cursor: default

  &.shine
    border-color: #ffd86a
    box-shadow: inset 0 0 14px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

  &.wobble
    animation: gm-wobble 420ms ease-in-out

// the name of the place stands at the bottom of its column as text
.gm-name
  position: absolute
  left: 4px
  right: 4px
  bottom: 3px
  padding: 0 4px
  border-radius: 8px
  background: rgba(255, 246, 220, 0.88)
  font-weight: 800
  font-size: 1rem
  line-height: 1.25
  color: #4a3a1f
  pointer-events: none

.gm-mark
  position: absolute
  top: 6px
  right: 6px
  pointer-events: none

.gm-actions
  display: flex
  justify-content: center
  gap: 10px
  flex-wrap: wrap

.gm-fb
  margin: 0
  min-height: 1.4em
  text-align: center
  font-weight: 800
  font-size: 1rem
  color: #3f321b
  align-self: center
  padding: 4px 14px
  border-radius: 12px
  background: rgba(255, 246, 220, 0.94)

  &:empty
    display: none

.still
  .gm-bowl
    transition: none

  .gm-glow
    animation: none

  .gm-col.shine, .gm-col.wobble
    animation: none

@keyframes gm-pulse
  0%, 100%
    opacity: 0.75
  50%
    opacity: 1

@keyframes gm-fade
  from
    opacity: 0
  to
    opacity: 1

@keyframes gm-wobble
  0%, 100%
    transform: translateX(0)
  25%
    transform: translateX(-4px)
  75%
    transform: translateX(4px)

@media (prefers-reduced-motion: reduce)
  .gm-bowl
    transition: none

  .gm-glow
    animation: none

  .gm-col.shine, .gm-col.wobble
    animation: none
</style>
