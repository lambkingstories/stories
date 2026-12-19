<script setup lang="ts">
/**
 * The roll on the shelf (Ezra 5,3.6; 6,1-2): in the library of the castle of Ahmetha the rolls lie in the niches of a shelf. Clue cards say how the roll that is looked for looks ("It is old.", "It is thin.",
 * "It has no seal.", "It is not on the top row."); the child taps the one roll that fits every clue. Round 1 (six rolls, two clues): a tap on a clue card darkens the rolls that do not fit it (a second tap
 * lights them again). Round 2 (twelve rolls, three clues, two of them look the same): the tool is gone, the child compares alone; the last clue is a denial about the row. A roll that fits is put
 * on the desk, rolled up (nothing is read, nothing is opened, no word about what is written in it); a roll that does not fit wobbles, a cross, "That is not the roll they are looking for. It does not fit every clue.",
 * a mistake, and the shelf stays as it was. Nobody can get stuck, there is no clock. The rolls only lie there and take no taps; the finger targets are the niches (one tap = one roll) and in round 1 the cards.
 * "Help me" appears after fifteen seconds without a tap and darkens the rolls that do not fit the next clue that is not applied yet (one clue for each help; the card that applies shines); when every clue
 * is applied the one roll that is left shines; it costs nothing. Keyboard: the arrow keys go from niche to niche, Enter or Space takes the roll, Tab goes to the cards. Less motion: nothing pulses.
 * Stars: `shelfStars(mistakes)`.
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
import { shelfStars } from '@/utils/heimkehrGames'
import { shelfFits, shelfLight, shelfNextClue, shelfPicture } from '@/utils/heimkehrNeu'
import type { RollShelfGame, ShelfClue, ShelfRoll } from '@/utils/heimkehrNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: RollShelfGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: one roll in each of the two rounds
progress.setGoal(props.game.rounds.length)

const IDLE_SECONDS = 15
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
/** The clues that are applied now (their numbers in `clues`): the tool of round 1 and the help put them here. */
const applied = ref<number[]>([])
const found = ref<number | null>(null)
const wrongAt = ref<number | null>(null)
const mistakes = ref(0)
const idle = ref(0)
const helping = ref(false)
const pulseClue = ref<number | null>(null)
const pulseRoll = ref<number | null>(null)
const finished = ref(false)
const message = ref('')
const markAt = ref<{ i: number; kind: 'good' | 'bad' } | null>(null)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let markSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const stars = computed(() => shelfStars(mistakes.value))
const light = computed(() => shelfLight(current.value, applied.value))
const isDark = (i: number) => applied.value.length > 0 && !light.value.includes(i)
const cells = computed(() => current.value.rolls.map((_, i) => i))
const L = computed(() => props.game.layout)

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
  pulseClue.value = null
  pulseRoll.value = null
}
function tickIdle() {
  if (finished.value) return
  later(tickIdle, 1000)
  if (phase.value === 'play') idle.value++
}
later(tickIdle, 1000)
function flash(i: number, kind: 'good' | 'bad') {
  const id = ++markSeq
  markAt.value = { i, kind }
  if (kind === 'bad') wrongAt.value = i
  later(() => {
    if (markSeq === id) {
      markAt.value = null
      wrongAt.value = null
    }
  }, 1300)
}

function tapRoll(i: number) {
  if (phase.value !== 'play' || finished.value) return
  touched()
  if (shelfFits(current.value, i)) {
    found.value = i
    phase.value = 'between'
    play('right')
    flash(i, 'good')
    progress.mark()
    say(t('app.adventure.rollShelfOk'), 0)
    later(() => {
      if (round.value >= props.game.rounds.length - 1) {
        finished.value = true
        return
      }
      round.value++
      applied.value = []
      found.value = null
      markAt.value = null
      phase.value = 'play'
      say('', 1)
    }, 2600)
    return
  }
  mistakes.value++
  play('wrong')
  flash(i, 'bad')
  say(t('app.adventure.rollShelfBad'))
}
function tapClue(k: number) {
  if (phase.value !== 'play' || !current.value.tool) return
  touched()
  applied.value = applied.value.includes(k) ? applied.value.filter((x) => x !== k) : [...applied.value, k]
  play('tap')
}
function again() {
  if (phase.value !== 'play') return
  touched()
  applied.value = []
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  helping.value = true
  const k = shelfNextClue(current.value, applied.value)
  if (k !== null) {
    applied.value = [...applied.value, k]
    pulseClue.value = k
    say(t('app.adventure.rollShelfHelpClue'), 4200)
  } else {
    pulseRoll.value = light.value[0] ?? null
    say(t('app.adventure.rollShelfHelpRoll'), 4200)
  }
}

/** The arrow keys go from niche to niche. */
function arrow(i: number, dc: number, dr: number) {
  const r = current.value
  const c = (i % r.cols) + dc
  const row = Math.floor(i / r.cols) + dr
  if (c < 0 || c >= r.cols || row < 0 || row >= r.rows) return
  ;(fieldEl.value?.querySelector(`[data-nook="${row * r.cols + c}"]`) as HTMLElement | null)?.focus()
}

// ---- looks
const nicheStyle = (i: number) => {
  const r = current.value
  const w = r.box.w / r.cols
  const h = r.box.h / r.rows
  return { left: `${r.box.x + (i % r.cols) * w}%`, top: `${r.box.y + Math.floor(i / r.cols) * h}%`, width: `${w}%`, height: `${h}%` }
}
const rollRatio = (r: ShelfRoll) => (r.thick ? 240 / 100 : 4)
const rollColour = (r: ShelfRoll) => (r.old ? '#8f7a5a' : '#e6d6a8')
const rollName = (r: ShelfRoll) => `rolle-${r.old ? 'alt' : 'neu'}-${r.thick ? 'dick' : 'duenn'}`
const clueText = (c: ShelfClue): string => {
  if (c.kind === 'notRow') return t('app.adventure.rollShelfClueNotTop')
  if (c.kind === 'old') return t(c.value ? 'app.adventure.rollShelfClueOld' : 'app.adventure.rollShelfClueNew')
  if (c.kind === 'thick') return t(c.value ? 'app.adventure.rollShelfClueThick' : 'app.adventure.rollShelfClueThin')
  return t(c.value ? 'app.adventure.rollShelfClueSeal' : 'app.adventure.rollShelfClueNoSeal')
}
const clueLabel = (k: number) => t('app.adventure.rollShelfClueLabel', { n: k + 1, total: current.value.clues.length, text: clueText(current.value.clues[k]!) })
const rollLabel = (i: number) => {
  const r = current.value
  const roll = r.rolls[i]!
  const row = Math.floor(i / r.cols)
  const rowWord = r.rows === 2 ? (row === 0 ? 'Row0' : 'Row2') : ['Row0', 'Row1', 'Row2'][row]!
  const text = t('app.adventure.rollShelfRoll', {
    age: t(roll.old ? 'app.adventure.rollShelfWordOld' : 'app.adventure.rollShelfWordNew'),
    thickness: t(roll.thick ? 'app.adventure.rollShelfWordThick' : 'app.adventure.rollShelfWordThin'),
    seal: t(roll.seal ? 'app.adventure.rollShelfWordSeal' : 'app.adventure.rollShelfWordNoSeal'),
    row: t(`app.adventure.rollShelfWord${rowWord}`),
    col: t(`app.adventure.rollShelfWordCol${(i % r.cols) + 1}`)
  })
  return isDark(i) ? `${text}, ${t('app.adventure.rollShelfDarkWord')}` : text
}
const picture = (i: number): string => shelfPicture(props.game, current.value.rolls[i]!)
const ratioOf = (i: number): number => rollRatio(current.value.rolls[i]!)
const colourOf = (i: number): string => rollColour(current.value.rolls[i]!)
const nameOf = (i: number): string => rollName(current.value.rolls[i]!)
const hasSeal = (i: number): boolean => current.value.rolls[i]!.seal
const foundRoll = computed(() => (found.value === null ? null : current.value.rolls[found.value]!))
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
          :style="{ backgroundImage: `url(${src(current.background)})`, backgroundPosition: `${current.focus ?? 50}% 50%`, aspectRatio: String(game.ratio ?? 1.5) }"
          role="group"
          :aria-label="t('app.adventure.rollShelfField')"
        )
          button(
            v-for="i in cells"
            :key="`${round}-${i}`"
            type="button"
            class="gm-nook"
            :class="{ dark: isDark(i), wobble: wrongAt === i, shine: pulseRoll === i, found: found === i }"
            :data-nook="i"
            :style="nicheStyle(i)"
            :aria-label="rollLabel(i)"
            :disabled="phase !== 'play'"
            @click="tapRoll(i)"
            @keydown.left.prevent="arrow(i, -1, 0)"
            @keydown.right.prevent="arrow(i, 1, 0)"
            @keydown.up.prevent="arrow(i, 0, -1)"
            @keydown.down.prevent="arrow(i, 0, 1)"
          )
            span(class="gm-roll" :style="{ width: `${L.rollW}%` }" aria-hidden="true")
              GameImage(:src="picture(i)" :ratio="ratioOf(i)" :colour="colourOf(i)" :label="nameOf(i)")
              span(v-if="hasSeal(i)" class="gm-seal" :style="{ left: `${L.sealAt.x}%`, top: `${L.sealAt.y}%`, width: `${L.sealW}%` }")
                GameImage(:src="game.seal" :ratio="1" colour="#7a3b24" round label="siegel")
            span(v-if="isDark(i)" class="gm-shade" aria-hidden="true")
            span(v-if="markAt && markAt.i === i" class="gm-mark" aria-hidden="true")
              GameMark(:kind="markAt.kind")
      div(class="gm-low")
        div(class="gm-cards" role="list")
          template(v-for="(c, k) in current.clues" :key="`${round}-c${k}`")
            button(
              v-if="current.tool"
              type="button"
              class="gm-card"
              :class="{ on: applied.includes(k), shine: pulseClue === k }"
              :style="{ backgroundImage: `url(${src(game.card)})` }"
              :aria-pressed="applied.includes(k)"
              :aria-label="clueLabel(k)"
              :disabled="phase !== 'play'"
              @click="tapClue(k)"
            ) {{ clueText(c) }}
            div(
              v-else
              class="gm-card"
              role="listitem"
              :class="{ on: applied.includes(k), shine: pulseClue === k }"
              :style="{ backgroundImage: `url(${src(game.card)})` }"
              :aria-label="clueLabel(k)"
            ) {{ clueText(c) }}
        div(class="gm-desk" aria-hidden="true")
          GameImage(:src="game.desk" :ratio="640 / 300" colour="#b08a5a" label="pult")
          span(v-if="foundRoll" class="gm-on-desk")
            GameImage(:src="shelfPicture(game, foundRoll)" :ratio="rollRatio(foundRoll)" :colour="rollColour(foundRoll)" :label="rollName(foundRoll)")
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.rollShelfAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.rollShelfHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.rollShelfDone')" @next="emit('done', stars)")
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

.gm-round
  margin: 0
  align-self: center
  padding: 1px 12px
  border-radius: 999px
  background: rgba(255, 246, 220, 0.94)
  font-weight: 800
  font-size: 1rem
  color: #5f4f35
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

// every niche is one finger target; the roll, the seal and the shade lie in it and take no taps
.gm-nook
  position: absolute
  box-sizing: border-box
  display: flex
  align-items: flex-end
  justify-content: center
  min-width: 44px
  min-height: 44px
  padding: 0 0 4.5%
  border: 2px solid transparent
  border-radius: 6px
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

  &.found
    border-color: #2fae54
    box-shadow: 0 0 10px rgba(47, 174, 84, 0.8)

.gm-roll
  position: relative
  display: block
  pointer-events: none

.gm-seal
  position: absolute
  display: block
  transform: translate(-50%, -50%)
  pointer-events: none

.gm-shade
  position: absolute
  inset: 0
  border-radius: 6px
  background: repeating-linear-gradient(45deg, rgba(20, 14, 6, 0.62), rgba(20, 14, 6, 0.62) 6px, rgba(20, 14, 6, 0.74) 6px, rgba(20, 14, 6, 0.74) 12px)
  pointer-events: none

.gm-mark
  position: absolute
  top: 2px
  right: 2px
  pointer-events: none

.gm-low
  display: flex
  gap: 8px
  align-items: stretch

.gm-cards
  flex: 1 1 auto
  display: flex
  flex-direction: column
  gap: 6px
  min-width: 0

.gm-card
  box-sizing: border-box
  display: flex
  align-items: center
  justify-content: center
  min-height: 52px
  padding: 4px 10px
  border: 3px solid #b99a5a
  border-radius: 12px
  background-color: #f1e6c4
  background-size: 100% 100%
  box-shadow: 0 2px 4px rgba(60, 40, 10, 0.35)
  font-family: inherit
  font-weight: 800
  font-size: 1rem
  line-height: 1.25
  text-align: center
  color: #3f321b

  &.on
    border-color: #6b4a1c
    box-shadow: 0 0 0 3px #ffd86a

  &.shine
    animation: gm-pulse 1300ms ease-in-out infinite

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 2px

button.gm-card
  cursor: pointer

  &:disabled
    cursor: default

.gm-desk
  position: relative
  flex: 0 0 36%
  align-self: flex-end

.gm-on-desk
  position: absolute
  left: 14%
  top: 8%
  width: 72%
  display: block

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
  .gm-nook.shine, .gm-nook.wobble, .gm-card.shine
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
  .gm-nook.shine, .gm-nook.wobble, .gm-card.shine
    animation: none
</style>
