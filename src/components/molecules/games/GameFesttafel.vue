<script setup lang="ts">
/**
 * The feast table (2 Chronicles 35,17; 2 Kings 23,21-23): long tables seen from above, every place a round plate; the places lie in rows and in columns. Every place gets one kind of food (flat bread,
 * olives, a jug, in round 2 also the bitter herbs). The rule: in every row and in every column each kind stands only once (a picture sudoku, no time). Some places are laid already and fixed (a double rim).
 * The child taps a kind (a ring around it), then a free place; a kind that is already in this row or this column is not taken (a cross, "That is already in this row." or "... in this column.", a mistake).
 * A place the child laid can be tapped again and is emptied (when no kind is chosen); a fixed place wobbles ("This one is fixed."). When a place is left where nothing fits any more, the text says
 * "Nothing fits here. Take something away." and "Undo" shines (no mistake). When a place is tapped, its row and its column are outlined with a dashed line (not by colour alone).
 * When every place is laid, the four lamps at the edge light up. "Undo" and "Start again" cost nothing. "Help me" after fifteen seconds lets one place shine that has only one possibility, with the kind that belongs
 * there (or "Undo" when an earlier move was not the right one); it costs nothing. Keyboard: the arrow keys go from place to place, the keys 1 to 4 choose a kind, Enter or Space puts it. Less motion: nothing pulses.
 * Nothing moves over a place or a kind that is tapped: the lamps and the outline do not take taps. Points (for "Go on"): every place that carries the right kind for the first time counts once (6 + 10).
 * Stars: `feastStars(mistakes)`.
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
import { feastStars } from '@/utils/josiaGames'
import { feastCell, feastClear, feastConflict, feastDead, feastFilled, feastHint, feastPut, feastSolve, feastStart } from '@/utils/josiaNeu'
import type { FeastGrid, FeastTableGame } from '@/utils/josiaNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: FeastTableGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: every place that is empty at the start (6 + 10)
progress.setGoal(props.game.rounds.reduce((n, r) => n + feastStart(r).flat().filter((v) => v === 0).length, 0))
/** The one solution of every round (the help and the points use it). */
const solutions: FeastGrid[] = props.game.rounds.map((r) => feastSolve(r, 1)[0] ?? feastStart(r))

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
const grid = ref<FeastGrid>(feastStart(props.game.rounds[0]!))
/** The moves of this round (the place and what stood there before), what "Undo" takes back. */
const history = ref<{ r: number; c: number; before: number }[]>([])
const food = ref<number | null>(null)
const at = ref<{ r: number; c: number } | null>(null)
const mistakes = ref(0)
const counted = ref<string[]>([])
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const lit = ref(false)
const message = ref('')
const wobble = ref<string | null>(null)
const badAt = ref<string | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let wobbleSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const size = computed(() => current.value.size)
const solution = computed(() => solutions[Math.min(round.value, solutions.length - 1)]!)
const stars = computed(() => feastStars(mistakes.value))
const foods = computed(() => props.game.foods.slice(0, size.value))
const fixedAt = (r: number, c: number) => current.value.givens[r]![c]! > 0
const dead = computed(() => feastDead(grid.value))
const hinted = computed(() => (helping.value && phase.value === 'play' ? feastHint(grid.value, solution.value) : null))
const hintUndo = computed(() => helping.value && phase.value === 'play' && hinted.value === null && history.value.length > 0)
const placed = computed(() => grid.value.flat().filter((v, k) => v > 0 && !fixedAt(Math.floor(k / size.value), k % size.value)).length)
const total = computed(() => current.value.givens.flat().filter((v) => v === 0).length)
const countText = computed(() => t('app.adventure.feastSetCount', { n: placed.value, total: total.value }))
const cells = computed(() => Array.from({ length: size.value * size.value }, (_, k) => ({ r: Math.floor(k / size.value), c: k % size.value })))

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

function flash(r: number, c: number, kind: 'wobble' | 'bad') {
  const id = ++wobbleSeq
  const k = `${r}-${c}`
  wobble.value = k
  if (kind === 'bad') badAt.value = k
  later(() => {
    if (wobbleSeq === id) {
      wobble.value = null
      badAt.value = null
    }
  }, 1100)
}

function pickFood(f: number) {
  if (phase.value !== 'play') return
  touched()
  food.value = food.value === f ? null : f
  play('tap')
}

function tapPlace(r: number, c: number) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  at.value = { r, c }
  if (fixedAt(r, c)) {
    flash(r, c, 'wobble')
    say(t('app.adventure.feastSetFixed'))
    return
  }
  const here = grid.value[r]![c]!
  if (food.value === null) {
    if (here > 0) {
      // an own place is emptied
      history.value = [...history.value, { r, c, before: here }]
      grid.value = feastClear(grid.value, r, c)
      play('tap')
      say(dead.value ? t('app.adventure.feastSetStuck') : '', dead.value ? 5000 : 1)
    } else say(t('app.adventure.feastSetPick'), 3000)
    return
  }
  const clash = feastConflict(grid.value, r, c, food.value)
  if (clash) {
    mistakes.value++
    play('wrong')
    flash(r, c, 'bad')
    say(t(clash === 'row' ? 'app.adventure.feastSetRow' : 'app.adventure.feastSetCol'))
    return
  }
  const next = feastPut(grid.value, r, c, food.value)!
  history.value = [...history.value, { r, c, before: here }]
  grid.value = next
  play('snap')
  const key = `${round.value}:${r}-${c}`
  if (food.value === solution.value[r]![c] && !counted.value.includes(key)) {
    counted.value = [...counted.value, key]
    progress.mark()
  }
  if (feastFilled(next)) return endRound()
  if (feastDead(next)) say(t('app.adventure.feastSetStuck'), 6000)
  else say(t('app.adventure.feastSetOk'), 1500)
}

function endRound() {
  phase.value = 'between'
  lit.value = true
  play('star')
  say(t('app.adventure.feastSetRoundDone'), 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    grid.value = feastStart(props.game.rounds[round.value]!)
    history.value = []
    food.value = null
    at.value = null
    lit.value = false
    phase.value = 'play'
    say('', 1)
  }, 3400)
}
function undo() {
  if (phase.value !== 'play' || history.value.length === 0) return
  touched()
  const last = history.value[history.value.length - 1]!
  const g = grid.value.map((row) => [...row])
  g[last.r]![last.c] = last.before
  grid.value = g
  history.value = history.value.slice(0, -1)
  say('', 1)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  grid.value = feastStart(current.value)
  history.value = []
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  helping.value = true
  if (hinted.value) food.value = null
  say(t(hinted.value ? 'app.adventure.feastSetHelpGo' : 'app.adventure.feastSetHelpBack'), 4200)
}

/** The arrow keys go from place to place, the keys 1 to 4 choose a kind. */
function arrow(r: number, c: number, dc: number, dr: number) {
  const nr = r + dr
  const nc = c + dc
  if (nr < 0 || nc < 0 || nr >= size.value || nc >= size.value) return
  ;(fieldEl.value?.querySelector(`[data-place="${nr}-${nc}"]`) as HTMLElement | null)?.focus()
}
function digit(e: KeyboardEvent) {
  const n = Number(e.key)
  if (Number.isInteger(n) && n >= 1 && n <= size.value) pickFood(n)
}

// ---- looks
const cellStyle = (r: number, c: number) => {
  const b = feastCell(props.game, size.value, r, c)
  return { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }
}
const bandRow = computed(() => {
  if (!at.value) return null
  const b = feastCell(props.game, size.value, at.value.r, 0)
  return { left: `${b.x}%`, top: `${b.y}%`, width: `${props.game.grid.w}%`, height: `${b.h}%` }
})
const bandCol = computed(() => {
  if (!at.value) return null
  const b = feastCell(props.game, size.value, 0, at.value.c)
  return { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${props.game.grid.h}%` }
})
const clothStyle = computed(() => ({ left: `${props.game.clothBox.x}%`, top: `${props.game.clothBox.y}%`, width: `${props.game.clothBox.w}%`, height: `${props.game.clothBox.h}%` }))
const lampStyle = (s: { x: number; y: number }) => ({ left: `${s.x}%`, top: `${s.y}%`, width: `${props.game.lamps.w}%` })
const valueAt = (r: number, c: number): number => grid.value[r]?.[c] ?? 0
const foodImage = (r: number, c: number): string => props.game.foods[valueAt(r, c) - 1]?.image ?? ''
const foodLabel = (v: number) => props.game.foods[v - 1]?.label ?? ''
const placeLabel = (r: number, c: number) => {
  const v = grid.value[r]![c]!
  const p = { r: r + 1, c: c + 1, food: foodLabel(v) }
  return t(v === 0 ? 'app.adventure.feastSetEmpty' : fixedAt(r, c) ? 'app.adventure.feastSetFixedPlace' : 'app.adventure.feastSetFilled', p)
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
          :style="{ backgroundImage: `url(${src(game.background)})`, aspectRatio: String(game.ratio) }"
          role="group"
          :aria-label="t('app.adventure.feastSetField')"
          @keydown="digit"
        )
          span(v-for="(s, k) in game.lamps.spots" :key="`lamp${k}`" class="gm-lamp" :style="lampStyle(s)" aria-hidden="true")
            GameImage(:src="game.lamps.off" :ratio="160 / 300" colour="#8a7a5a" label="lampe-aus")
            span(class="gm-on" :class="{ lit }")
              GameImage(:src="game.lamps.on" :ratio="160 / 300" colour="#ffd070" label="lampe-an")
          span(class="gm-cloth" :style="clothStyle" aria-hidden="true")
            GameImage(:src="game.cloth" :ratio="1" colour="#efe6cc" label="tuch")
          span(v-if="bandRow" class="gm-band" :style="bandRow" aria-hidden="true")
          span(v-if="bandCol" class="gm-band" :style="bandCol" aria-hidden="true")
          button(
            v-for="cell in cells"
            :key="`${round}-${cell.r}-${cell.c}`"
            type="button"
            class="gm-place"
            :class="{ shine: hinted && hinted.r === cell.r && hinted.c === cell.c, wobble: wobble === `${cell.r}-${cell.c}`, fixed: fixedAt(cell.r, cell.c) }"
            :data-place="`${cell.r}-${cell.c}`"
            :style="cellStyle(cell.r, cell.c)"
            :aria-label="placeLabel(cell.r, cell.c)"
            :disabled="phase !== 'play'"
            @click="tapPlace(cell.r, cell.c)"
            @keydown.left.prevent="arrow(cell.r, cell.c, -1, 0)"
            @keydown.right.prevent="arrow(cell.r, cell.c, 1, 0)"
            @keydown.up.prevent="arrow(cell.r, cell.c, 0, -1)"
            @keydown.down.prevent="arrow(cell.r, cell.c, 0, 1)"
          )
            span(class="gm-plate" aria-hidden="true")
              GameImage(:src="fixedAt(cell.r, cell.c) ? game.placeFixed : game.place" :ratio="1" :colour="fixedAt(cell.r, cell.c) ? '#d8c9a0' : '#e8dfc4'" round :label="fixedAt(cell.r, cell.c) ? 'platz-fest' : 'platz'")
            span(v-if="valueAt(cell.r, cell.c) > 0" class="gm-food" aria-hidden="true")
              GameImage(:src="foodImage(cell.r, cell.c)" :ratio="1" colour="#b08a4a" :label="foodLabel(valueAt(cell.r, cell.c))")
            span(v-if="badAt === `${cell.r}-${cell.c}`" class="gm-mark")
              GameMark(kind="bad")
          span(v-if="lit" class="gm-ok" aria-hidden="true")
            GameMark(kind="good")
      div(class="gm-foods" role="group" :aria-label="t('app.adventure.feastSetFoods')")
        button(
          v-for="f in foods"
          :key="f.id"
          type="button"
          class="gm-food-btn"
          :class="{ sel: food === f.id, shine: hinted && hinted.food === f.id }"
          :data-food="f.id"
          :aria-label="f.label"
          :aria-pressed="food === f.id"
          :disabled="phase !== 'play'"
          @click="pickFood(f.id)"
        )
          GameImage(:src="f.image" :ratio="1" colour="#b08a4a" :label="f.label")
      p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :class="{ pulse: (dead || hintUndo) && phase === 'play' }" :disabled="history.length === 0 || phase !== 'play'" @click="undo") {{ t('app.adventure.feastSetUndo') }}
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.feastSetAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.feastSetHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.feastSetDone')" @next="emit('done', stars)")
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

.gm-cloth
  position: absolute
  display: block
  pointer-events: none

  :deep(.gi), :deep(img)
    height: 100%
    object-fit: contain

.gm-lamp
  position: absolute
  display: block
  pointer-events: none

.gm-on
  position: absolute
  inset: 0
  opacity: 0
  transition: opacity 900ms ease

  &.lit
    opacity: 1

// the row and the column of the place that was tapped, outlined with a dashed line (not by colour alone)
.gm-band
  position: absolute
  box-sizing: border-box
  pointer-events: none
  border: 2px dashed #6b4a1c
  border-radius: 10px

.gm-place
  position: absolute
  box-sizing: border-box
  display: block
  min-width: 44px
  min-height: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 50%
  background: transparent
  cursor: pointer
  font-family: inherit

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 1px

  &:disabled
    cursor: default

  &.shine
    border-color: #ffd86a
    box-shadow: 0 0 12px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

  &.wobble
    animation: gm-wobble 420ms ease-in-out

.gm-plate
  position: absolute
  inset: 3%
  display: block
  pointer-events: none

.gm-food
  position: absolute
  inset: 16%
  display: block
  pointer-events: none

.gm-mark
  position: absolute
  top: -4px
  right: -4px
  pointer-events: none

.gm-ok
  position: absolute
  top: 6px
  right: 10px
  pointer-events: none

.gm-foods
  display: flex
  justify-content: center
  gap: 10px
  flex-wrap: wrap

.gm-food-btn
  box-sizing: border-box
  width: 58px
  height: 58px
  padding: 3px
  border: 3px solid transparent
  border-radius: 14px
  background: rgba(255, 246, 220, 0.7)
  cursor: pointer

  &.sel
    border-color: #6b4a1c
    background: #fff3c4
    box-shadow: 0 0 0 3px #ffd86a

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
  .gm-on
    transition: none

  .gm-place.shine, .gm-place.wobble, .gm-food-btn.shine, .gm-actions .pulse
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
  .gm-on
    transition: none

  .gm-place.shine, .gm-place.wobble, .gm-food-btn.shine, .gm-actions .pulse
    animation: none
</style>
