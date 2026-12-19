<script setup lang="ts">
/**
 * The lever (Ezra 3,7-8.10): from the side the big block lies at the edge of the pit; the two builders have pushed a long beam under its edge. The child puts the prop stone on one of nine plates under the beam
 * (the two arrow buttons move it one plate, a tap on a plate puts it there, the arrow keys do the same) and lets the builders press ("Press"). The farther the prop is from the block, the higher the block rises,
 * but the harder it is for the builders: the block must rise to the golden line (then the rollers slide under it) and the builders must manage it. If they do not, or if the block stays below the line, nothing is lost:
 * a cross, a short text (in round 1 it says which way to move the prop), a try is counted, and the prop and the block stay where they are. There is always a plate that works; there is no clock.
 * Round 1: one block; round 2: a flat one (a wide range of plates) and the big one, the foundation stone (one plate only). The pictures only lie there; the finger targets are the arrow buttons and the plate columns;
 * nothing moves over them. A plate column is narrow on a phone (nine in a row), so the two arrow buttons (at least 44 pixels) are the way that always works.
 * "Help me" appears after fifteen seconds without a tap and lets the nearest plate that works shine, with the arrow button that leads there; it costs nothing. Less motion: nothing glides, nothing pulses.
 * Stars: `leverStars(tries that failed)`.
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
import { leverStars } from '@/utils/heimkehrGames'
import { leverHeight, leverHintPlace, leverOutcome } from '@/utils/heimkehrNeu'
import type { LeverLiftGame, LeverStone } from '@/utils/heimkehrNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: LeverLiftGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: one block in round 1, two in round 2
progress.setGoal(props.game.rounds.reduce((n, r) => n + r.stones.length, 0))

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ratio = computed(() => props.game.ratio ?? 1.5)

const round = ref(0)
const idx = ref(0)
const place = ref(props.game.rounds[0]!.stones[0]!.start)
const phase = ref<'aim' | 'press' | 'between'>('aim')
/** What the builders do now: standing, pressing, or the block rolls (the rollers are under it, the block moves to the pit). */
const act = ref<'ready' | 'push'>('ready')
const rise = ref(0) // the lift of the block in units
const rollers = ref(false)
const sinking = ref(false)
const gone = ref(false)
const mistakes = ref(0)
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const message = ref('')
const markAt = ref<'good' | 'bad' | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let markSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const stone = computed<LeverStone>(() => current.value.stones[Math.min(idx.value, current.value.stones.length - 1)]!)
const stars = computed(() => leverStars(mistakes.value))
const places = computed(() => Array.from({ length: props.game.length - 1 }, (_, k) => k + 1))
const hintPlace = computed(() => (helping.value && phase.value === 'aim' ? leverHintPlace(props.game, stone.value, place.value) : null))
const hintWay = computed(() => (hintPlace.value === null ? 0 : Math.sign(hintPlace.value - place.value)))

function say(text: string, ms = 3600) {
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
  if (phase.value === 'aim') idle.value++
}
later(tickIdle, 1000)
function flash(kind: 'good' | 'bad') {
  const id = ++markSeq
  markAt.value = kind
  later(() => {
    if (markSeq === id) markAt.value = null
  }, 1400)
}

// ---- the prop
function setPlace(p: number) {
  if (phase.value !== 'aim' || finished.value) return
  touched()
  const n = Math.max(1, Math.min(props.game.length - 1, p))
  if (n !== place.value) {
    place.value = n
    play('tap')
  }
}
const nearer = () => setPlace(place.value - 1)
const farther = () => setPlace(place.value + 1)
function keys(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    nearer()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    farther()
  }
}

// ---- pressing
function press() {
  if (phase.value !== 'aim' || finished.value) return
  touched()
  const g = props.game
  const st = stone.value
  const res = leverOutcome(g, st, place.value)
  phase.value = 'press'
  act.value = 'push'
  play('tap')
  // how high the block rises: to the golden line when it works, a bit when the builders do not manage it, as far as the lever goes when it is not high enough
  rise.value = res === 'ok' ? st.need : res === 'heavy' ? 0.3 : Math.min(leverHeight(g, place.value), st.need - 0.2)
  later(() => {
    if (res === 'ok') {
      rollers.value = true
      later(() => {
        // the block rolls to the pit and goes down into it
        sinking.value = true
        play('snap')
        flash('good')
        progress.mark()
        const last = idx.value >= current.value.stones.length - 1
        const lastRound = round.value >= g.rounds.length - 1
        say(t(last && lastRound ? 'app.adventure.leverLiftEnd' : 'app.adventure.leverLiftOk'), 0)
        later(() => {
          gone.value = true
          if (!last) return nextStone()
          if (lastRound) {
            finished.value = true
            return
          }
          play('star')
          later(nextRound, 1800)
        }, 1300)
      }, 600)
      return
    }
    // a try that did not work: the beam springs back, nothing else changes
    mistakes.value++
    play('wrong')
    flash('bad')
    const way = st.direction
    say(t(res === 'heavy' ? (way ? 'app.adventure.leverLiftHeavyWay' : 'app.adventure.leverLiftHeavy') : way ? 'app.adventure.leverLiftLowWay' : 'app.adventure.leverLiftLow'))
    later(() => {
      rise.value = 0
      act.value = 'ready'
      later(() => {
        phase.value = 'aim'
      }, 450)
    }, 700)
  }, 950)
}
function resetStone(st: LeverStone) {
  place.value = st.start
  rise.value = 0
  rollers.value = false
  sinking.value = false
  gone.value = false
  act.value = 'ready'
  phase.value = 'aim'
}
function nextStone() {
  idx.value++
  resetStone(stone.value)
  say('', 1)
}
function nextRound() {
  round.value++
  idx.value = 0
  resetStone(stone.value)
  say('', 1)
}
function again() {
  if (phase.value !== 'aim') return
  touched()
  resetStone(stone.value)
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'aim') return
  helping.value = true
  say(t('app.adventure.leverLiftHelpGo'), 4200)
}

// ---- looks: the picture is a side view; x is percent of the width, y percent of the height; a length in width percent turns into height percent with the ratio.
// The beam rests level at the height of the hands of the builders on the prop stone; its left end reaches in behind the block. When the builders press, the beam turns about the prop:
// the left end (and the block with it) rises, the right end goes down (and the builders go down a little with it).
const L = computed(() => props.game.layout)
const unit = computed(() => L.value.beamW / props.game.length)
const thick = computed(() => L.value.beamW / 12 * 0.62)
const plateW = computed(() => unit.value * 0.92)
const plateH = computed(() => (plateW.value * 36) / 110)
/** The height of the hands of the builders above the ground (width percent): 41 % of the picture in the upright pose, 37 % bent over (measured at the pictures). */
const HANDS_READY = 0.41
const HANDS_PUSH = 0.37
/** Where the beam ends in the picture of the builders (share of the width of the picture): the end of the short beam in their hands. */
const HANDS_X = 0.19
const restH = computed(() => HANDS_READY * L.value.menW)
const propH = computed(() => Math.max(1, restH.value - plateH.value - thick.value / 2))
const propW = computed(() => (propH.value * 190) / 150)
const riseW = (units: number) => (units * L.value.unitH) / ratio.value
/** The angle of the beam (degrees, positive = the left end goes up) for a lift of `units`. */
const angleFor = (units: number): number => {
  const s = riseW(units) / (place.value * unit.value)
  return (Math.asin(Math.max(-1, Math.min(1, s))) * 180) / Math.PI
}
const dropW = computed(() => (rise.value > 0 ? ((props.game.length - place.value) * unit.value * Math.sin((angleFor(rise.value) * Math.PI) / 180)) : 0))
const beamStyle = computed(() => ({
  left: `${L.value.beamX}%`,
  width: `${L.value.beamW}%`,
  height: `${thick.value * ratio.value}%`,
  top: `${L.value.ground - (restH.value + thick.value / 2) * ratio.value}%`,
  transformOrigin: `${(place.value / props.game.length) * 100}% 50%`,
  transform: `rotate(${angleFor(rise.value).toFixed(2)}deg)`
}))
const SIZE: Record<LeverStone['id'], [number, number]> = { mittel: [380, 230], gross: [520, 300], flach: [340, 140] }
const stoneW = computed(() => SIZE[stone.value.id][0] * L.value.scale)
const stoneLeft = computed(() => L.value.beamX + L.value.overlap - stoneW.value)
const stoneStyle = computed(() => ({
  left: `${sinking.value ? L.value.pitX : stoneLeft.value}%`,
  width: `${stoneW.value}%`,
  bottom: `${sinking.value ? 100 - L.value.pitY : 100 - L.value.ground + rise.value * L.value.unitH}%`
}))
const rollerW = computed(() => 440 * L.value.scale * 0.4)
const rollerStyle = (k: number) => ({ left: `${(sinking.value ? L.value.pitX : stoneLeft.value) + stoneW.value * (k === 0 ? 0.12 : 0.55)}%`, width: `${rollerW.value}%`, bottom: `${sinking.value ? 100 - L.value.pitY : 100 - L.value.ground}%` })
const lineStyle = computed(() => ({ left: '0%', width: `${stoneLeft.value + stoneW.value + 1}%`, top: `${L.value.ground - stone.value.need * L.value.unitH}%` }))
const plateStyle = (k: number) => ({ left: `${L.value.beamX + k * unit.value - plateW.value / 2}%`, width: `${plateW.value}%`, bottom: `${100 - L.value.ground}%` })
const propStyle = computed(() => ({ left: `${L.value.beamX + place.value * unit.value - propW.value / 2}%`, width: `${propW.value}%`, bottom: `${100 - L.value.ground + plateH.value * ratio.value}%` }))
const colStyle = (k: number) => ({ left: `${L.value.beamX + (k - 0.5) * unit.value}%`, width: `${unit.value}%` })
const menStyle = computed(() => {
  // the hands follow the end of the beam: the builders go down about as far as the end goes (a little less, they bend their knees)
  const bend = act.value === 'push' ? (HANDS_READY - HANDS_PUSH) * L.value.menW : 0
  const down = Math.max(0, dropW.value * 0.85 - bend)
  return { left: `${L.value.menX}%`, width: `${L.value.menW}%`, bottom: `${100 - L.value.ground - down * ratio.value}%` }
})
const stoneLabel = computed(() => t(stone.value.id === 'gross' ? 'app.adventure.leverLiftStoneBig' : stone.value.id === 'flach' ? 'app.adventure.leverLiftStoneFlat' : 'app.adventure.leverLiftStoneMid'))
const plateLabel = (k: number) => t(k === place.value ? 'app.adventure.leverLiftPlateHere' : 'app.adventure.leverLiftPlate', { n: k, total: props.game.length - 1 })
const countText = computed(() => t('app.adventure.leverLiftCount', { n: mistakes.value }))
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
          tabindex="0"
          :aria-label="`${t('app.adventure.leverLiftField')} ${stoneLabel}`"
          @keydown="keys"
        )
          span(class="gm-line" :style="lineStyle" aria-hidden="true")
            span(class="gm-line-text" :style="{ maxWidth: `${stoneLeft - 1}%` }") ▼ {{ t('app.adventure.leverLiftLine') }}
          span(v-for="k in places" :key="`pl${k}`" class="gm-pic gm-plate" :style="plateStyle(k)" aria-hidden="true")
            GameImage(:src="game.plate" :ratio="110 / 36" colour="#d9d0b8" label="marke")
          span(v-if="!gone" class="gm-pic gm-stone" :class="{ sink: sinking }" :style="stoneStyle" aria-hidden="true")
            GameImage(:src="stone.image" :ratio="SIZE[stone.id][0] / SIZE[stone.id][1]" colour="#e6dcc4" :label="`quader-${stone.id}`")
          template(v-if="rollers && !gone")
            span(v-for="k in 2" :key="`ro${k}`" class="gm-pic gm-roller" :class="{ sink: sinking }" :style="rollerStyle(k - 1)" aria-hidden="true")
              GameImage(:src="game.roller" :ratio="4" colour="#b08a5a" label="rundholz")
          span(class="gm-pic gm-beam" :class="{ move: phase === 'press' }" :style="beamStyle" aria-hidden="true")
            GameImage(:src="game.beam" :ratio="12" colour="#a8814e" label="balken" class="gm-stretch")
          span(class="gm-pic gm-prop" :style="propStyle" aria-hidden="true")
            GameImage(:src="game.prop" :ratio="190 / 150" colour="#9a9488" round label="stuetzstein")
          span(class="gm-pic gm-men" :style="menStyle" aria-hidden="true")
            GameImage(:src="act === 'push' ? game.men.push : game.men.ready" :ratio="1" colour="#c9b48a" :label="act === 'push' ? 'maenner-druecken' : 'maenner-bereit'")
          span(v-if="markAt" class="gm-mark" aria-hidden="true")
            GameMark(:kind="markAt")
          button(
            v-for="k in places"
            :key="`col${k}`"
            type="button"
            class="gm-col"
            :class="{ here: k === place, shine: hintPlace === k }"
            tabindex="-1"
            :data-plate="k"
            :style="colStyle(k)"
            :aria-label="plateLabel(k)"
            :disabled="phase !== 'aim'"
            @click="setPlace(k)"
          )
      div(class="gm-controls")
        button(type="button" class="gm-step" :class="{ shine: hintWay < 0 }" data-way="near" :disabled="phase !== 'aim' || place <= 1" :aria-label="t('app.adventure.leverLiftNear')" @click="nearer") ◀
        AdvButton(tone="gold" class="gm-press" :disabled="phase !== 'aim'" @click="press") {{ t('app.adventure.leverLiftPress') }}
        button(type="button" class="gm-step" :class="{ shine: hintWay > 0 }" data-way="far" :disabled="phase !== 'aim' || place >= game.length - 1" :aria-label="t('app.adventure.leverLiftFar')" @click="farther") ▶
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="phase !== 'aim'" @click="again") {{ t('app.adventure.leverLiftAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'aim'" tone="gold" small @click="helpMe") {{ t('app.adventure.leverLiftHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.leverLiftDone')" @next="emit('done', stars)")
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

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 2px

// the pictures only lie there and take no taps
.gm-pic, .gm-line, .gm-mark
  position: absolute
  display: block
  pointer-events: none

.gm-plate
  z-index: 0

.gm-prop
  z-index: 1

.gm-beam
  z-index: 2

  &.move
    transition: transform 900ms ease

  :deep(.gi), :deep(img), :deep(.gi-stand)
    height: 100%
    object-fit: fill
    aspect-ratio: auto

.gm-stone
  z-index: 3
  filter: drop-shadow(0 2px 3px rgba(60, 40, 10, 0.6))
  transition: bottom 900ms ease, left 900ms ease

  &.sink
    opacity: 0
    transition: bottom 900ms ease-in, left 900ms ease, opacity 600ms ease-in 450ms

.gm-roller
  z-index: 4
  filter: drop-shadow(0 2px 2px rgba(60, 40, 10, 0.6))
  transition: left 900ms ease, bottom 900ms ease

  &.sink
    opacity: 0
    transition: left 900ms ease, bottom 900ms ease, opacity 600ms ease-in 450ms

// the builders stand in front of the end of the beam and follow it a little when it goes down
.gm-men
  z-index: 5
  transition: bottom 900ms ease

.gm-line
  height: 0
  border-top: 3px dashed #e0a800
  z-index: 6

.gm-line-text
  position: absolute
  left: 4px
  bottom: 2px
  padding: 0 6px
  border-radius: 8px
  background: rgba(255, 246, 220, 0.9)
  font-weight: 800
  font-size: 1rem
  line-height: 1.1
  color: #5a3d00
  white-space: normal
  box-sizing: border-box

.gm-mark
  top: 6px
  right: 6px
  z-index: 8

// the plate columns lie over the whole height of the field; nothing else in the field takes a tap
.gm-col
  position: absolute
  top: 0
  bottom: 0
  z-index: 10
  box-sizing: border-box
  padding: 0
  border: 0
  border-bottom: 5px solid transparent
  background: transparent
  cursor: pointer

  &.here
    border-bottom-color: rgba(107, 74, 28, 0.9)

  &.shine
    background: rgba(255, 220, 110, 0.4)
    border-bottom-color: #ffd86a
    animation: gm-pulse 1300ms ease-in-out infinite

  &:disabled
    cursor: default

.gm-controls
  display: flex
  align-items: center
  justify-content: center
  gap: 12px

.gm-step
  min-width: 56px
  min-height: 52px
  padding: 0
  border: 3px solid #6b4a1c
  border-radius: 14px
  background: #fff3c4
  font-size: 1.4rem
  font-weight: 900
  color: #4a3a1f
  cursor: pointer

  &:disabled
    opacity: 0.45
    cursor: default

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 2px

  &.shine
    border-color: #ffd86a
    box-shadow: 0 0 12px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

.gm-press
  min-width: 120px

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
  .gm-stone, .gm-roller, .gm-beam.move, .gm-men
    transition: none

  .gm-col.shine, .gm-step.shine
    animation: none

@keyframes gm-pulse
  0%, 100%
    opacity: 0.75
  50%
    opacity: 1

@media (prefers-reduced-motion: reduce)
  .gm-stone, .gm-roller, .gm-beam.move, .gm-men
    transition: none

  .gm-col.shine, .gm-step.shine
    animation: none
</style>
