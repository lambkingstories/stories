<script setup lang="ts">
/**
 * The stack of bread for the guests (Job 42,11): a stack of flatbreads of different sizes lies on a board on the long table in the yard; a wooden paddle lies beside it. A tap on a loaf lets the paddle reach under
 * that loaf and turn it over together with all the loaves above it (the order of that part of the stack is reversed). The smallest loaf is to lie on top and the biggest at the bottom (round 1: four loaves, round 2:
 * five). Every move is allowed, no move is wrong, and every move can be turned back by the same tap ("One step back" and "Start again" cost nothing); a tap on the top loaf changes nothing, says "Nothing happens."
 * and is no move. From the bottom up, each loaf that lies at its final place gets a tick (not only a color) and a soft sound; when a later move lays it wrong again the tick goes without a sound.
 * The rows of the stack are the finger targets (at least 44 pixels high); the pictures only lie there and never take a tap, and the paddle never covers a row (it takes no taps). No clock.
 * "Help me" appears after fifteen seconds without a tap and lets the loaf shine that is to be tapped next (the first step of the shortest way from the stack now); it costs nothing.
 * Keyboard: Tab or the arrow keys up and down go from loaf to loaf, Enter or Space turns. Less motion: nothing pulses and nothing glides. Stars: `breadStars(extra turns)` = the turns of the last try
 * of each round minus the shortest way, both rounds together.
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
import { breadStars, extraMoves } from '@/utils/hiobGames'
import {
  BREAD_BOARD_RATIO,
  BREAD_BOARD_TOP_PAD,
  BREAD_PADDLE_RATIO,
  BREAD_RATIO,
  breadCanFlip,
  breadFlip,
  breadHint,
  breadLoafH,
  breadLoafW,
  breadSettled,
  breadSorted
} from '@/utils/hiobNeu'
import type { BreadStack, BreadTowerGame } from '@/utils/hiobNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: BreadTowerGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: every loaf of both rounds (4 + 5)
progress.setGoal(props.game.rounds.reduce((n, r) => n + r.stack.length, 0))

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ratio = computed(() => props.game.ratio ?? 1)

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
const stack = ref<BreadStack>([...props.game.rounds[0]!.stack])
const history = ref<BreadStack[]>([])
const extra = ref(0)
const counted = ref<string[]>([])
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const lit = ref(false)
const message = ref('')
const wobble = ref<number | null>(null)
const paddleRow = ref<number | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let wobbleSeq = 0
let paddleSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const n = computed(() => stack.value.length)
const settled = computed(() => breadSettled(stack.value))
const stars = computed(() => breadStars(extra.value))
const hintedRow = computed<number | null>(() => {
  if (!helping.value || phase.value !== 'play') return null
  const h = breadHint(stack.value)
  return h === null ? null : h - 1
})
const countText = computed(() => t('app.adventure.breadTowerCount', { n: settled.value, total: n.value }))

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

function shake(row: number) {
  const id = ++wobbleSeq
  wobble.value = row
  later(() => {
    if (wobbleSeq === id) wobble.value = null
  }, 700)
}

/** Count each loaf the first time it lies at its final place (the settled loaves at the bottom). */
function countSettled(before: number) {
  const now = settled.value
  for (let i = 0; i < now; i++) {
    const size = stack.value[stack.value.length - 1 - i]!
    const key = `${round.value}:${size}`
    if (!counted.value.includes(key)) {
      counted.value = [...counted.value, key]
      progress.mark()
    }
  }
  if (now > before) play('snap')
}

function tapRow(row: number) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  const k = row + 1
  if (!breadCanFlip(stack.value, k)) {
    play('tap')
    shake(row)
    say(t('app.adventure.breadTowerNothing'), 2400)
    return
  }
  const before = settled.value
  history.value = [...history.value, stack.value]
  stack.value = breadFlip(stack.value, k)
  play('flip')
  const id = ++paddleSeq
  paddleRow.value = row
  later(() => {
    if (paddleSeq === id) paddleRow.value = null
  }, 900)
  countSettled(before)
  if (breadSorted(stack.value)) return endRound()
  say('', 1)
}

function endRound() {
  phase.value = 'between'
  lit.value = true
  extra.value += extraMoves(history.value.length, current.value.best)
  play('star')
  say(t('app.adventure.breadTowerRoundDone'), 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    stack.value = [...props.game.rounds[round.value]!.stack]
    history.value = []
    lit.value = false
    phase.value = 'play'
    say('', 1)
  }, 3400)
}
function undo() {
  if (phase.value !== 'play' || history.value.length === 0) return
  touched()
  stack.value = history.value[history.value.length - 1]!
  history.value = history.value.slice(0, -1)
  say('', 1)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  stack.value = [...current.value.stack]
  history.value = []
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  helping.value = true
  say(t('app.adventure.breadTowerHelpGo'), 4200)
}

/** The arrow keys go from loaf to loaf. */
function arrow(row: number, d: number) {
  const m = row + d
  if (m < 0 || m >= n.value) return
  ;(fieldEl.value?.querySelector(`[data-row="${m}"]`) as HTMLElement | null)?.focus()
}

// ---- looks (percent of the field)
const L = computed(() => props.game.layout)
/** The top of the band of row `row` (from the top) as a percent of the height: the stack stands on the board and grows upwards. */
const bandTop = (row: number) => L.value.boardTop - (n.value - row) * L.value.pitch
const rowOf = (size: number) => stack.value.indexOf(size)
/** A loaf rests with its foot at the bottom of its band (as in a real stack: the loaf above lies over its upper rim); the loaves above are in front. */
const loafStyle = (size: number) => {
  const row = rowOf(size)
  const w = breadLoafW(L.value, size)
  const h = breadLoafH(L.value, size, ratio.value)
  return { left: `${L.value.loafX - w / 2}%`, width: `${w}%`, top: `${bandTop(row) + L.value.pitch - h}%`, zIndex: 10 + (n.value - row) }
}
/** The loaves stand on the visible top edge of the board (the picture has a little room above it). */
const boardStyle = computed(() => ({
  left: `${L.value.boardX - L.value.boardW / 2}%`,
  width: `${L.value.boardW}%`,
  top: `${L.value.boardTop - L.value.boardW * BREAD_BOARD_RATIO * ratio.value * BREAD_BOARD_TOP_PAD}%`
}))
const paddleH = computed(() => L.value.paddleW * BREAD_PADDLE_RATIO * ratio.value)
const paddleStyle = computed(() => {
  if (paddleRow.value === null) return { left: `${L.value.paddleRest.x}%`, width: `${L.value.paddleW}%`, top: `${L.value.paddleRest.y}%` }
  const row = Math.min(paddleRow.value, n.value - 1)
  return { left: `${L.value.loafX - 4}%`, width: `${L.value.paddleW}%`, top: `${bandTop(row) + L.value.pitch - paddleH.value / 2}%` }
})
const loafColour = (size: number) => ['#d9b07a', '#d1a46c', '#c99a60', '#c18f58', '#b9854f'][size - 1]!
const rowStyle = (row: number) => ({ top: `${bandTop(row)}%`, height: `${L.value.pitch}%` })
const isSettled = (row: number) => row >= n.value - settled.value
const rowLabel = (row: number) =>
  t(isSettled(row) ? 'app.adventure.breadTowerLoafPlaced' : 'app.adventure.breadTowerLoaf', { size: stack.value[row], total: n.value, place: row + 1 })
const BOARD_RATIO = BREAD_BOARD_RATIO
const RATIO_OF = BREAD_RATIO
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
          :aria-label="t('app.adventure.breadTowerField')"
        )
          div(class="gm-box" :class="{ pushed: lit }" aria-hidden="true")
            span(class="gm-pic gm-board" :style="boardStyle")
              GameImage(:src="game.board" :ratio="1 / BOARD_RATIO" colour="#a77b4a" label="brett")
            span(
              v-for="size in stack.length"
              :key="`loaf${round}-${size}`"
              class="gm-pic gm-loaf"
              :style="loafStyle(size)"
            )
              GameImage(:src="game.loaves[size - 1]" :ratio="1 / RATIO_OF[size - 1]" :colour="loafColour(size)" :label="`fladen-${size}`")
          span(class="gm-pic gm-paddle" :class="{ at: paddleRow !== null }" :style="paddleStyle" aria-hidden="true")
            GameImage(:src="game.paddle" :ratio="1 / BREAD_PADDLE_RATIO" colour="#8a6338" label="schaufel")
          button(
            v-for="(size, row) in stack"
            :key="`row${row}`"
            type="button"
            class="gm-row"
            :class="{ shine: hintedRow === row, wobble: wobble === row, ok: isSettled(row) }"
            :data-row="row"
            :style="rowStyle(row)"
            :aria-label="rowLabel(row)"
            :disabled="phase !== 'play'"
            @click="tapRow(row)"
            @keydown.up.prevent="arrow(row, -1)"
            @keydown.down.prevent="arrow(row, 1)"
          )
            span(v-if="isSettled(row)" class="gm-tick" aria-hidden="true")
              GameMark(kind="good")
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="history.length === 0 || phase !== 'play'" @click="undo") {{ t('app.adventure.breadTowerBack') }}
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.breadTowerAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.breadTowerHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.breadTowerDone')" @next="emit('done', stars)")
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

// the pictures only lie there: the finger targets are the rows above them
.gm-box
  position: absolute
  inset: 0
  pointer-events: none
  transition: transform 700ms ease

  &.pushed
    transform: translateY(2.5%)

.gm-pic
  position: absolute
  display: block
  pointer-events: none

.gm-board
  z-index: 1

.gm-loaf
  transition: top 600ms ease

.gm-paddle
  z-index: 40
  transition: top 320ms ease, left 320ms ease

.gm-row
  position: absolute
  left: 0
  right: 0
  z-index: 50
  box-sizing: border-box
  display: block
  min-height: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 12px
  background: transparent
  cursor: pointer
  font-family: inherit

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: -3px

  &:disabled
    cursor: default

  &.shine
    border-color: #ffd86a
    box-shadow: inset 0 0 14px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

  &.wobble
    animation: gm-wobble 420ms ease-in-out

.gm-tick
  position: absolute
  top: 50%
  right: 6px
  transform: translateY(-50%)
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
  .gm-box, .gm-loaf, .gm-paddle
    transition: none

  .gm-row.shine, .gm-row.wobble
    animation: none

@keyframes gm-pulse
  0%, 100%
    opacity: 0.75
  50%
    opacity: 1

@keyframes gm-wobble
  0%, 100%
    transform: translateX(0)
  25%
    transform: translateX(-4px)
  75%
    transform: translateX(4px)

@media (prefers-reduced-motion: reduce)
  .gm-box, .gm-loaf, .gm-paddle
    transition: none

  .gm-row.shine, .gm-row.wobble
    animation: none
</style>
