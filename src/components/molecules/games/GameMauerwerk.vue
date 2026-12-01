<script setup lang="ts">
/**
 * Layer by layer (2 Kings 22,5-6; 2 Chronicles 34,10-12): a row of the wall of the house of the LORD is missing. The mason has pieces ready (one, two or three units wide), exactly as many as the row needs.
 * The child lays them from left to right into the gap; the rule of the mason: no joint may lie exactly above or below a joint of the row next to it. A piece that breaks the rule is not taken (a crack runs over
 * the joint, a cross, the text "Joint above joint.", a mistake); a piece that is taken sits (a tick, a soft tone). When no piece of the pile can be laid next, the text says "Take a piece back" (a mistake once for
 * each dead end) and the button "One piece back" shines. Tap a piece (it rises), then the opening; or the keyboard: Tab and the arrow keys choose a piece, Enter lays it. "One piece back" and "Start again" cost
 * nothing. "Help me" after fifteen seconds lets the piece shine that is allowed next and leads to the end (or the button "One piece back" when no end can be reached). Less motion: the pieces jump, nothing wiggles.
 * Nothing moves over a thing that is tapped: the pile lies below the wall, the opening is one big target. Points (for "Go on"): every unit of the gap that gets its first accepted piece counts once (3 + 4).
 * Stars: `wallStars(mistakes)`.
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
import { wallStars } from '@/utils/josiaGames'
import { WALL_PILE_HEIGHT_PX, WALL_PILE_UNIT_PX, wallDone, wallEnd, wallFree, wallGapIndex, wallHint, wallLay, wallLeft, wallStuck, wallUndo } from '@/utils/josiaNeu'
import type { WallworkGame } from '@/utils/josiaNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: WallworkGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: every position of the gap in both rounds (3 + 4)
progress.setGoal(props.game.rounds.reduce((n, r) => n + r.pile.length, 0))

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
/** The lengths of the pieces laid into the gap, from left to right. */
const laid = ref<number[]>([])
/** The piece of the pile that is lifted (an index into the pile that is left), or null. */
const selected = ref<number | null>(null)
const mistakes = ref(0)
/** The positions of the gap that got a first accepted piece (`round:position`), counted once. */
const counted = ref<string[]>([])
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const message = ref('')
const verdict = ref<'good' | 'bad' | null>(null)
const crack = ref<{ at: number; key: number } | null>(null)
const happy = ref(false)
const pileEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let verdictSeq = 0
let crackSeq = 0

const src = (p: string) => prependBaseUrl(p)
const ratio = computed(() => props.game.ratio ?? 1.5)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const stars = computed(() => wallStars(mistakes.value))
const left = computed(() => wallLeft(current.value, laid.value))
const bgSrc = computed(() => src(props.game.backgrounds[Math.min(round.value, props.game.backgrounds.length - 1)] ?? ''))
const gapAt = computed(() => wallGapIndex(current.value))
const stuck = computed(() => wallStuck(current.value, laid.value))
const hinted = computed(() => (helping.value && phase.value === 'play' ? wallHint(current.value, laid.value) : null))
const hintBack = computed(() => helping.value && phase.value === 'play' && hinted.value === null && laid.value.length > 0)
const countText = computed(() => t('app.adventure.wallLayCount', { n: laid.value.length, total: current.value.pile.length }))
const gapLabel = computed(() => {
  const n = wallFree(current.value, laid.value)
  return n === 1 ? t('app.adventure.wallLayGapOne') : t('app.adventure.wallLayGap', { n })
})
const pieceLabel = (len: number) => t(len === 1 ? 'app.adventure.wallLayPieceOne' : len === 2 ? 'app.adventure.wallLayPieceTwo' : 'app.adventure.wallLayPieceThree')

function say(text: string, ms = 3200) {
  const id = ++messageSeq
  message.value = text
  if (ms > 0)
    later(() => {
      if (messageSeq === id) message.value = ''
    }, ms)
}
function show(kind: 'good' | 'bad', ms = 1500) {
  const id = ++verdictSeq
  verdict.value = kind
  later(() => {
    if (verdictSeq === id) verdict.value = null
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

/** Lay a piece of length `len` into the gap (the next free place from the left). */
function lay(len: number) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  const rd = current.value
  const next = wallLay(rd, laid.value, len)
  selected.value = null
  if (!next) {
    // the rule is broken: not taken, the crack runs over the joint
    mistakes.value++
    play('wrong')
    const id = ++crackSeq
    crack.value = { at: wallEnd(laid.value, len), key: id }
    later(() => {
      if (crackSeq === id) crack.value = null
    }, 1500)
    show('bad')
    say(t('app.adventure.wallLayBad'))
    return
  }
  laid.value = next
  play('snap')
  const key = `${round.value}:${next.length - 1}`
  if (!counted.value.includes(key)) {
    counted.value = [...counted.value, key]
    progress.mark()
  }
  if (wallDone(rd, next)) return endRound()
  show('good', 900)
  if (wallStuck(rd, next)) {
    mistakes.value++
    say(t('app.adventure.wallLayStuck'), 5000)
  } else say(t('app.adventure.wallLayOk'), 1800)
}

function endRound() {
  phase.value = 'between'
  happy.value = true
  show('good', 2400)
  play('star')
  say(t('app.adventure.wallLayRoundDone'), 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    laid.value = []
    selected.value = null
    happy.value = false
    phase.value = 'play'
    say('', 1)
  }, 3200)
}

function tapPiece(i: number) {
  if (phase.value !== 'play') return
  touched()
  play('tap')
  selected.value = selected.value === i ? null : i
  if (selected.value !== null) say(t('app.adventure.wallLayPick'), 3000)
}
function tapGap() {
  if (phase.value !== 'play') return
  if (selected.value === null) {
    touched()
    say(t('app.adventure.wallLayFirst'), 3000)
    return
  }
  lay(left.value[selected.value]!)
}
/** The keyboard: Enter or Space lays the piece at once. */
function keyLay(i: number) {
  if (phase.value !== 'play') return
  lay(left.value[i]!)
}
function arrow(i: number, d: number) {
  const els = pileEl.value?.querySelectorAll<HTMLElement>('[data-piece]')
  if (!els || els.length === 0) return
  els[Math.max(0, Math.min(els.length - 1, i + d))]?.focus()
}
function back() {
  if (phase.value !== 'play' || laid.value.length === 0) return
  touched()
  laid.value = wallUndo(laid.value)
  selected.value = null
  say('', 1)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  laid.value = []
  selected.value = null
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  helping.value = true
  say(t(hinted.value === null ? 'app.adventure.wallLayHelpBack' : 'app.adventure.wallLayHelpGo'), 4200)
}

// ---- looks
const box = computed(() => current.value.box)
const rowsTopDown = computed(() => current.value.rows.map((r, k) => ({ r, k })).reverse())
const openStyle = computed(() => ({ left: `${box.value.x}%`, top: `${box.value.y}%`, width: `${box.value.w}%`, height: `${box.value.h}%` }))
const rowStyle = computed(() => ({ height: `${100 / current.value.rows.length}%` }))
const stoneStyle = (start: number, len: number) => ({ left: `${(start / current.value.width) * 100}%`, width: `${(len / current.value.width) * 100}%` })
const stoneImage = (len: number, k: number) => props.game.pieces[(len === 1 ? 1 : len === 2 ? 2 : 3) as 1 | 2 | 3][k % 2]!
/** The pieces of a finished row with their start units. */
const rowPieces = (row: number[]) => {
  let at = 0
  return row.map((len) => {
    const s = at
    at += len
    return { len, start: s }
  })
}
const laidPieces = computed(() => rowPieces(laid.value))
const crackStyle = computed(() => {
  if (!crack.value) return {}
  const rowFrac = 1 / current.value.rows.length
  const openHFrac = box.value.h / 100 / ratio.value // height of the opening as a share of the width of the field
  const hPx = 2 * rowFrac * openHFrac // height of the crack as a share of the width of the field
  const wPct = ((hPx * 0.2333) / (box.value.w / 100)) * 100
  const mid = (current.value.rows.length - gapAt.value - 0.5) * rowFrac * 100
  return { left: `${(crack.value.at / current.value.width) * 100}%`, top: `${mid}%`, height: `${2 * rowFrac * 100}%`, width: `${wPct}%` }
})
const masonStyle = computed(() => {
  const m = props.game.masonAt
  return { left: `${m.x - m.w / 2}%`, top: `${m.y - (m.w * ratio.value) / props.game.masonRatio}%`, width: `${m.w}%` }
})
const pileStyle = (len: number) => ({ width: `${len * WALL_PILE_UNIT_PX}px`, height: `${WALL_PILE_HEIGHT_PX}px` })
const pileRatio = (len: number) => (len * 250) / 240
</script>

<template lang="pug">
  div(class="gm" :class="{ still }")
    template(v-if="!finished")
      p(v-if="game.rounds.length > 1" class="gm-round") {{ t('app.adventure.gameRound', { n: round + 1, total: game.rounds.length }) }}
      p(class="gm-hint") {{ current.hint }}
      div(class="gm-wrap")
        div(
          class="gm-field"
          :style="{ backgroundImage: `url(${bgSrc})`, aspectRatio: String(ratio) }"
          role="group"
          :aria-label="t('app.adventure.wallLayField')"
        )
          span(class="gm-mason" :class="{ happy }" :style="masonStyle" aria-hidden="true")
            GameImage(:src="game.mason" :ratio="game.masonRatio" colour="#c9b58a" label="maurer")
          div(class="gm-open" :style="openStyle")
            div(v-for="row in rowsTopDown" :key="row.k" class="gm-row" :class="{ gap: row.k === gapAt }" :style="rowStyle")
              template(v-if="row.r === 'gap'")
                span(class="gm-hollow" :style="{ backgroundImage: `url(${src(game.hollow)})` }" aria-hidden="true")
                span(v-for="(p, k) in laidPieces" :key="`l${k}`" class="gm-stone gm-laid" :style="stoneStyle(p.start, p.len)" aria-hidden="true")
                  GameImage(:src="stoneImage(p.len, k)" :ratio="pileRatio(p.len)" colour="#d6cdb4" :label="`stein-${p.len}`")
              template(v-else)
                span(v-for="(p, k) in rowPieces(row.r)" :key="`f${k}`" class="gm-stone" :style="stoneStyle(p.start, p.len)" aria-hidden="true")
                  GameImage(:src="stoneImage(p.len, k + row.k)" :ratio="pileRatio(p.len)" colour="#d6cdb4" :label="`stein-${p.len}`")
            span(v-if="crack" :key="crack.key" class="gm-crack" :style="crackStyle" aria-hidden="true")
              GameImage(:src="game.crack" :ratio="70 / 300" colour="#3a3226" label="riss")
            button(
              type="button"
              class="gm-gap"
              :class="{ ready: selected !== null }"
              data-gap="1"
              :aria-label="gapLabel"
              :disabled="phase !== 'play'"
              @click="tapGap"
            )
          span(v-if="verdict" class="gm-verdict" aria-hidden="true")
            GameMark(:kind="verdict")
      div(ref="pileEl" class="gm-pile" role="group" :aria-label="t('app.adventure.wallLayPile')")
        button(
          v-for="(len, i) in left"
          :key="`p${i}-${len}`"
          type="button"
          class="gm-piece"
          :class="{ sel: selected === i, shine: hinted === len && left.indexOf(len) === i }"
          :data-piece="i"
          :data-len="len"
          :style="pileStyle(len)"
          :aria-label="pieceLabel(len)"
          :aria-pressed="selected === i"
          :disabled="phase !== 'play'"
          @click="tapPiece(i)"
          @keydown.enter.prevent="keyLay(i)"
          @keydown.space.prevent="keyLay(i)"
          @keydown.left.prevent="arrow(i, -1)"
          @keydown.right.prevent="arrow(i, 1)"
        )
          GameImage(:src="stoneImage(len, i)" :ratio="pileRatio(len)" colour="#d6cdb4" :label="`stein-${len}`")
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :class="{ pulse: (stuck || hintBack) && phase === 'play' }" :disabled="laid.length === 0 || phase !== 'play'" @click="back") {{ t('app.adventure.wallLayBack') }}
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.wallLayAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.wallLayHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.wallLayDone')" @next="emit('done', stars)")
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
  background-color: #cbbf9a
  background-size: cover
  background-position: center

// the opening of the wall: the rows lie in it (percent of the opening)
.gm-open
  position: absolute
  background: #5a4a36

.gm-row
  position: relative
  width: 100%

.gm-hollow
  position: absolute
  inset: 0
  background-color: #4a3d2e
  background-size: cover
  background-position: left center

.gm-stone
  position: absolute
  top: 0
  height: 100%
  display: block
  box-sizing: border-box

  :deep(.gi)
    height: 100%

  :deep(img)
    height: 100%
    object-fit: fill

  :deep(.gi-stand)
    height: 100%
    border-radius: 0
    aspect-ratio: auto !important

.gm-laid
  animation: gm-drop 260ms ease-out

// the one big target: the whole opening (the crack, the tick and the mason never lie over it as targets: they do not take taps)
.gm-gap
  position: absolute
  inset: 0
  min-height: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 4px
  background: transparent
  cursor: pointer

  &.ready
    border-color: rgba(255, 216, 106, 0.95)
    box-shadow: inset 0 0 14px rgba(255, 220, 110, 0.7)

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 1px

  &:disabled
    cursor: default

.gm-crack
  position: absolute
  transform: translate(-50%, -50%)
  pointer-events: none
  animation: gm-flash 1500ms ease-out forwards

.gm-mason
  position: absolute
  display: block
  pointer-events: none

  &.happy
    animation: gm-wiggle 900ms ease-in-out 1

.gm-verdict
  position: absolute
  top: 6px
  right: 8px
  pointer-events: none

.gm-pile
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 8px
  min-height: 50px
  padding: 0 4px

.gm-piece
  position: relative
  box-sizing: border-box
  min-width: 44px
  min-height: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 6px
  background: transparent
  cursor: pointer
  font-family: inherit
  transition: transform 160ms ease

  :deep(.gi)
    height: 100%

  :deep(img)
    height: 100%
    object-fit: fill

  :deep(.gi-stand)
    height: 100%
    aspect-ratio: auto !important

  &.sel
    transform: translateY(-6px)
    border-color: #ffd86a
    box-shadow: 0 6px 10px rgba(60, 40, 10, 0.45)

  &.shine
    border-color: #ffd86a
    box-shadow: 0 0 12px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 2px

  &:disabled
    cursor: default

.gm-actions
  display: flex
  justify-content: center
  gap: 10px
  flex-wrap: wrap

  .pulse
    animation: gm-pulse 1300ms ease-in-out infinite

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
  .gm-piece, .gm-laid, .gm-crack
    transition: none
    animation: none

  .gm-piece.shine, .gm-actions .pulse, .gm-mason.happy
    animation: none

@keyframes gm-pulse
  0%, 100%
    opacity: 0.75
  50%
    opacity: 1

@keyframes gm-drop
  from
    transform: translateY(-14%)
    opacity: 0.4
  to
    transform: none
    opacity: 1

@keyframes gm-flash
  0%
    opacity: 0
  15%, 70%
    opacity: 1
  100%
    opacity: 0

@keyframes gm-wiggle
  0%, 100%
    transform: rotate(0)
  30%
    transform: rotate(-3deg)
  65%
    transform: rotate(3deg)

@media (prefers-reduced-motion: reduce)
  .gm-piece, .gm-laid, .gm-crack
    transition: none
    animation: none

  .gm-piece.shine, .gm-actions .pulse, .gm-mason.happy
    animation: none
</style>
