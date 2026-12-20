<script setup lang="ts">
/**
 * Jugs for the meal (Job 1,4): two clay jugs without marks stand in the yard, a small one and a big one, with the well on one side and the trough on the other. A row of cups over each jug shows how much it holds
 * (3 and 5); the water in a jug is the number of full cups. Only three things are allowed: a tap on a jug and then on the well fills it full, then on the trough empties it, then on the other jug pours the one into
 * the other (until the one is empty or the other is full). In the big jug the water is to reach exactly to the golden ring (round 1: 2 cups, round 2: 4 cups). Nothing is lost, nothing breaks, there is no clock,
 * and nobody can get stuck (every state has a way to the ring: "Empty" and "One step back" always work). A tap that would change nothing wobbles the jug, says "Nothing happens." and is no move.
 * The four columns of the field (well, small jug, big jug, trough) are the finger targets; the pictures only lie there and never take a tap. "One step back" and "Start again" cost nothing.
 * "Help me" appears after fifteen seconds without a tap and lets the next jug or place of the shortest way shine; it costs nothing. Keyboard: Tab or the left and right arrow keys go from column to column,
 * Enter or Space taps. Less motion: nothing pulses and nothing glides. Stars: `decantStars(extra moves)` = the moves of the last try of each round minus the shortest way, both rounds together.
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
import { decantStars, extraMoves } from '@/utils/hiobGames'
import {
  DECANT_CUP_RATIO,
  DECANT_FOOT,
  DECANT_JUG_RATIO,
  DECANT_RING_RATIO,
  DECANT_RING_SHARE,
  DECANT_TROUGH_RATIO,
  DECANT_WELL_RATIO,
  decantApply,
  decantDone,
  decantHint,
  decantPicH,
  decantSource
} from '@/utils/hiobNeu'
import type { DecantGame, DecantJug, DecantMove, DecantState } from '@/utils/hiobNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: DecantGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: one ring in each of the two rounds
progress.setGoal(props.game.rounds.length)

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ratio = computed(() => props.game.ratio ?? 1.5)

type Col = 'well' | 'small' | 'big' | 'trough'
const COLS: Col[] = ['well', 'small', 'big', 'trough']
const KS = [0, 1] as const

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
const water = ref<DecantState>([0, 0])
const history = ref<DecantState[]>([])
const selected = ref<DecantJug | null>(null)
const extra = ref(0)
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const lit = ref(false)
const message = ref('')
const markAt = ref<{ col: Col; kind: 'good' | 'bad' } | null>(null) // the tick at the big jug when a ring is reached
const wobble = ref<Col | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let markSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const caps = computed(() => current.value.caps)
const target = computed(() => current.value.target)
const stars = computed(() => decantStars(extra.value))
const hinted = computed<DecantMove | null>(() => (helping.value && phase.value === 'play' ? decantHint(water.value, caps.value, target.value) : null))
/** The column that shines: the jug to tap first, or (when that jug is selected) the place the move goes to. */
const shineAt = computed<Col | null>(() => {
  const h = hinted.value
  if (!h) return null
  const jugCol = (j: DecantJug): Col => (j === 0 ? 'small' : 'big')
  if (selected.value !== decantSource(h)) return jugCol(decantSource(h))
  return h.kind === 'fill' ? 'well' : h.kind === 'empty' ? 'trough' : jugCol(h.to)
})
const countText = computed(() => t('app.adventure.decantCount', { n: water.value[1], total: caps.value[1] }))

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

/** A tap that changes nothing: the column wobbles a little (no cross: it is no mistake). */
function shake(col: Col) {
  const id = ++markSeq
  wobble.value = col
  later(() => {
    if (markSeq === id) wobble.value = null
  }, 1200)
}

const jugCol = (j: DecantJug): Col => (j === 0 ? 'small' : 'big')

const isSel = (c: Col): boolean => (c === 'small' && selected.value === 0) || (c === 'big' && selected.value === 1)

function attempt(m: DecantMove, col: Col) {
  const n = decantApply(water.value, caps.value, m)
  selected.value = null
  if (!n) {
    // nothing would change: the jug wobbles, it is no move and no mistake
    play('tap')
    shake(col)
    say(t('app.adventure.decantNothing'), 2400)
    return
  }
  history.value = [...history.value, water.value]
  water.value = n
  play('bead')
  if (decantDone(n, target.value)) return endRound()
  say('', 1)
}

function tapCol(col: Col) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  if (col === 'small' || col === 'big') {
    const j: DecantJug = col === 'small' ? 0 : 1
    if (selected.value === null) {
      selected.value = j
      play('tap')
      say(t('app.adventure.decantLifted'), 0)
      return
    }
    if (selected.value === j) {
      selected.value = null
      play('tap')
      say('', 1)
      return
    }
    return attempt({ kind: 'pour', from: selected.value, to: j }, jugCol(selected.value))
  }
  if (selected.value === null) {
    play('tap')
    say(t('app.adventure.decantPickFirst'), 2600)
    return
  }
  attempt(col === 'well' ? { kind: 'fill', jug: selected.value } : { kind: 'empty', jug: selected.value }, jugCol(selected.value))
}

function endRound() {
  phase.value = 'between'
  lit.value = true
  extra.value += extraMoves(history.value.length, current.value.best)
  progress.mark()
  markAt.value = { col: 'big', kind: 'good' }
  play('star')
  say(`${t('app.adventure.decantOk')} ${t('app.adventure.decantRoundDone')}`, 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    water.value = [0, 0]
    history.value = []
    selected.value = null
    lit.value = false
    markAt.value = null
    phase.value = 'play'
    say('', 1)
  }, 3400)
}
function undo() {
  if (phase.value !== 'play' || history.value.length === 0) return
  touched()
  water.value = history.value[history.value.length - 1]!
  history.value = history.value.slice(0, -1)
  selected.value = null
  say('', 1)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  water.value = [0, 0]
  history.value = []
  selected.value = null
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  const h = decantHint(water.value, caps.value, target.value)
  if (h && selected.value !== null && selected.value !== decantSource(h)) selected.value = null // put the other jug down first
  helping.value = true
  say(t('app.adventure.decantHelpGo'), 4200)
}

/** The arrow keys go from column to column. */
function arrow(i: number, d: number) {
  const n = i + d
  if (n < 0 || n > 3) return
  ;(fieldEl.value?.querySelector(`[data-col="${COLS[n]}"]`) as HTMLElement | null)?.focus()
}

// ---- looks (percent of the field)
const L = computed(() => props.game.layout)
const colLeft = (i: number) => L.value.cols.slice(0, i).reduce((a, b) => a + b, 0)
const colMid = (i: number) => colLeft(i) + L.value.cols[i]! / 2
const LIFT = 6
const jugStyle = (k: 0 | 1) => {
  const w = L.value.jugW[k]
  const h = decantPicH(w, DECANT_JUG_RATIO[k], ratio.value)
  const up = selected.value === k ? LIFT : 0
  // the visible foot of the painted jug stands at `ground` (the picture has a little empty room below it)
  return { left: `${colMid(k + 1) - w / 2}%`, width: `${w}%`, top: `${L.value.ground + DECANT_FOOT.jug[k] * h - h - up}%` }
}
const cupH = computed(() => decantPicH(L.value.cupW, DECANT_CUP_RATIO, ratio.value))
const cupStyle = (k: 0 | 1, i: number) => {
  const rowW = caps.value[k] * L.value.cupW
  return { left: `${colMid(k + 1) - rowW / 2 + i * L.value.cupW}%`, width: `${L.value.cupW}%`, top: `${L.value.cupTop[k]}%` }
}
const ringStyle = computed(() => {
  const w = L.value.cupW * DECANT_RING_SHARE
  const h = decantPicH(w, DECANT_RING_RATIO, ratio.value)
  const rowW = caps.value[1] * L.value.cupW
  const cx = colMid(2) - rowW / 2 + (target.value - 0.5) * L.value.cupW
  return { left: `${cx - w / 2}%`, width: `${w}%`, top: `${L.value.cupTop[1] + cupH.value / 2 - h / 2}%` }
})
const wellStyle = computed(() => {
  const w = L.value.well.w
  const h = decantPicH(w, DECANT_WELL_RATIO, ratio.value)
  return { left: `${colMid(0) - w / 2}%`, width: `${w}%`, top: `${L.value.well.bottom + DECANT_FOOT.well * h - h}%` }
})
const troughStyle = computed(() => {
  const w = L.value.trough.w
  const h = decantPicH(w, DECANT_TROUGH_RATIO, ratio.value)
  return { left: `${colMid(3) - w / 2}%`, width: `${w}%`, top: `${L.value.trough.bottom + DECANT_FOOT.trough * h - h}%` }
})
const glowStyle = computed(() => ({ left: `${colMid(2) - L.value.cols[2]! / 2}%`, width: `${L.value.cols[2]}%`, top: `${L.value.cupTop[1] - 4}%`, height: '22%' }))
const JUG_COLOUR = ['#b9774a', '#a96a40']
const colName = (c: Col) => t({ well: 'app.adventure.decantNameWell', small: 'app.adventure.decantNameSmall', big: 'app.adventure.decantNameBig', trough: 'app.adventure.decantNameTrough' }[c])
const colLabel = (c: Col) => {
  if (c === 'well') return t('app.adventure.decantWellLabel')
  if (c === 'trough') return t('app.adventure.decantTroughLabel')
  const k = c === 'small' ? 0 : 1
  const label = t('app.adventure.decantJugLabel', { size: t(k === 0 ? 'app.adventure.decantSizeSmall' : 'app.adventure.decantSizeBig'), n: water.value[k], total: caps.value[k] })
  return k === 1 ? `${label}. ${t('app.adventure.decantTarget', { n: target.value })}` : label
}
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
          :aria-label="t('app.adventure.decantField')"
        )
          span(class="gm-pic" :style="wellStyle" aria-hidden="true")
            GameImage(:src="game.well" :ratio="1 / DECANT_WELL_RATIO" colour="#a89a7e" label="brunnen")
          span(class="gm-pic" :style="troughStyle" aria-hidden="true")
            GameImage(:src="game.trough" :ratio="1 / DECANT_TROUGH_RATIO" colour="#a89a7e" label="trog")
          template(v-for="k in KS" :key="`jug${k}`")
            span(class="gm-pic gm-jug" :class="{ up: selected === k }" :style="jugStyle(k)" aria-hidden="true")
              GameImage(:src="game.jugs[k]" :ratio="1 / DECANT_JUG_RATIO[k]" :colour="JUG_COLOUR[k]" :label="k === 0 ? 'krug-klein' : 'krug-gross'")
            span(
              v-for="i in caps[k]"
              :key="`cup${round}-${k}-${i}`"
              class="gm-pic gm-cup"
              :style="cupStyle(k, i - 1)"
              aria-hidden="true"
            )
              GameImage(
                :src="i <= water[k] ? game.cup.full : game.cup.empty"
                :ratio="1 / DECANT_CUP_RATIO"
                :colour="i <= water[k] ? '#6fa8d6' : '#d2b08a'"
                :label="i <= water[k] ? 'becher-voll' : 'becher-leer'"
              )
          span(class="gm-pic gm-ring" :class="{ on: lit }" :style="ringStyle" aria-hidden="true")
            GameImage(:src="game.ring" :ratio="1 / DECANT_RING_RATIO" colour="#e2b94a" round label="marke")
          span(v-if="lit" class="gm-glow" :style="glowStyle" aria-hidden="true")
          button(
            v-for="(c, i) in COLS"
            :key="`col${c}`"
            type="button"
            class="gm-col"
            :class="{ shine: shineAt === c, wobble: wobble === c, sel: isSel(c) }"
            :data-col="c"
            :style="{ left: `${colLeft(i)}%`, width: `${L.cols[i]}%` }"
            :aria-label="colLabel(c)"
            :aria-pressed="isSel(c)"
            :disabled="phase !== 'play'"
            @click="tapCol(c)"
            @keydown.left.prevent="arrow(i, -1)"
            @keydown.right.prevent="arrow(i, 1)"
          )
            span(class="gm-name" aria-hidden="true") {{ colName(c) }}
            span(v-if="markAt && markAt.col === c" class="gm-mark" aria-hidden="true")
              GameMark(:kind="markAt.kind")
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="history.length === 0 || phase !== 'play'" @click="undo") {{ t('app.adventure.decantBack') }}
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.decantAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.decantHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.decantDone')" @next="emit('done', stars)")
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

// the pictures only lie there: the finger targets are the four columns above them
.gm-pic, .gm-glow
  position: absolute
  display: block
  pointer-events: none

.gm-jug
  transition: top 220ms ease

  &.up
    filter: drop-shadow(0 0 5px #ffe28a) drop-shadow(0 0 2px #8a5a14)

.gm-ring
  z-index: 3
  opacity: 0.95

  &.on
    filter: drop-shadow(0 0 6px #fff1a8) drop-shadow(0 0 3px #b8892a)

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

// the name of the column stands at its bottom as text
.gm-name
  position: absolute
  left: 0
  right: 0
  bottom: 3px
  padding: 0 1px
  text-align: center
  white-space: nowrap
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
  right: 4px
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
  .gm-jug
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
  .gm-jug
    transition: none

  .gm-glow
    animation: none

  .gm-col.shine, .gm-col.wobble
    animation: none
</style>
