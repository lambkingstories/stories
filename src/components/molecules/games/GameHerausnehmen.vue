<script setup lang="ts">
/**
 * Take the money out (2 Chronicles 34,14 "when they took out the money"; 2 Kings 22,9): seen from above, the little bags of the money (and in round 2 two flat baskets) lie close together in an open chest. Every
 * one has a loop that shows the way out. A tap on a thing that is free (nothing lies between it and the edge of the chest in the direction of its loop) lets it glide out (a soft tone, a tick); a thing that
 * is not free wobbles, a cross, "Something is still in the way.", a mistake. There is no "back" (what is out is out), but the game cannot get stuck: every free thing only helps. When the last thing is out,
 * the roll lies on the floor of the chest (it is never touched, there is no word about it). "Start again" costs nothing. "Help me" after fifteen seconds lets one free thing shine (the one with the most things
 * waiting behind it); it costs nothing. Keyboard: the arrow keys go from thing to thing, Enter or Space pulls. Less motion: the things vanish at once, nothing wobbles or pulses.
 * The things that move are only the ones that were tapped (and are then out of the game); every thing that is left stays where it is and is a target of at least 44 pixels.
 * Points (for "Go on"): every thing that goes out counts once (11 + 16). Stars: `moneyStars(mistakes)`.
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
import { moneyStars } from '@/utils/josiaGames'
import { moneyCell, moneyFree, moneyHint, moneyScrollVisible, moneyTurn } from '@/utils/josiaNeu'
import type { MoneyDir, MoneyItem, MoneyOutGame } from '@/utils/josiaNeu'
import { prependBaseUrl } from '@/utils/function'

const props = defineProps<{ game: MoneyOutGame }>()
const emit = defineEmits<{ done: [stars: number] }>()
const { t } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { later } = useTimers()
const progress = useTaskProgress()
// the goal: every thing of both rounds (11 + 16)
progress.setGoal(props.game.rounds.reduce((n, r) => n + r.items.length, 0))

const IDLE_SECONDS = 15
const SLIDE_MS = 500
const still = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const round = ref(0)
const phase = ref<'play' | 'between'>('play')
/** The things that are out (indexes into the items of the round). */
const gone = ref<number[]>([])
/** The things that are gliding out right now (still drawn). */
const leaving = ref<number[]>([])
const mistakes = ref(0)
const counted = ref<string[]>([])
const idle = ref(0)
const helping = ref(false)
const finished = ref(false)
const message = ref('')
const wobble = ref<number | null>(null)
const badAt = ref<number | null>(null)
const lit = ref(false)
const fieldEl = ref<HTMLElement | null>(null)
let messageSeq = 0
let wobbleSeq = 0

const src = (p: string) => prependBaseUrl(p)
const current = computed(() => props.game.rounds[Math.min(round.value, props.game.rounds.length - 1)]!)
const goneSet = computed(() => new Set(gone.value))
const stars = computed(() => moneyStars(mistakes.value))
const hinted = computed(() => (helping.value && phase.value === 'play' ? moneyHint(current.value, goneSet.value) : null))
const outCount = computed(() => gone.value.length)
const hasBasket = computed(() => current.value.items.some((it) => it.kind === 'basket'))
const countText = computed(() => t(hasBasket.value ? 'app.adventure.chestOutCountPieces' : 'app.adventure.chestOutCountBags', { n: outCount.value, total: current.value.items.length }))
const scrollShown = computed(() => moneyScrollVisible(current.value, goneSet.value))
const visible = computed(() => current.value.items.map((_, i) => i).filter((i) => !gone.value.includes(i) || leaving.value.includes(i)))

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

function pull(i: number) {
  if (phase.value !== 'play' || finished.value || gone.value.includes(i)) return
  touched()
  const rd = current.value
  if (!moneyFree(rd, goneSet.value, i)) {
    mistakes.value++
    play('wrong')
    const id = ++wobbleSeq
    wobble.value = i
    badAt.value = i
    later(() => {
      if (wobbleSeq === id) {
        wobble.value = null
        badAt.value = null
      }
    }, 1100)
    say(t('app.adventure.chestOutBlocked'))
    return
  }
  gone.value = [...gone.value, i]
  leaving.value = [...leaving.value, i]
  later(() => {
    leaving.value = leaving.value.filter((k) => k !== i)
  }, still ? 0 : SLIDE_MS + 60)
  play('bead')
  const key = `${round.value}:${i}`
  if (!counted.value.includes(key)) {
    counted.value = [...counted.value, key]
    progress.mark()
  }
  say(t('app.adventure.chestOutOk'), 1400)
  if (gone.value.length >= rd.items.length) endRound()
}

function endRound() {
  phase.value = 'between'
  lit.value = true
  play('star')
  say(t('app.adventure.chestOutRoundDone'), 0)
  later(() => {
    if (round.value >= props.game.rounds.length - 1) {
      finished.value = true
      return
    }
    round.value++
    gone.value = []
    leaving.value = []
    lit.value = false
    phase.value = 'play'
    say('', 1)
  }, 3600)
}
function again() {
  if (phase.value !== 'play') return
  touched()
  gone.value = []
  leaving.value = []
  say('', 1)
}
function helpMe() {
  touched()
  if (phase.value !== 'play') return
  helping.value = true
  say(t('app.adventure.chestOutHelpGo'), 4200)
}
/** The arrow keys go from thing to thing (the order of the things on the chest). */
function arrow(i: number, d: number) {
  const els = Array.from(fieldEl.value?.querySelectorAll<HTMLElement>('[data-item]:not([disabled])') ?? [])
  const at = els.findIndex((e) => e.dataset.item === String(i))
  els[Math.max(0, Math.min(els.length - 1, at + d))]?.focus()
}

// ---- looks
const itemStyle = (i: number) => {
  const it = current.value.items[i]!
  const c = moneyCell(props.game, current.value, it.x, it.y)
  const w = c.w * it.w
  const out = leaving.value.includes(i)
  const rd = current.value
  // how far it glides (percent of its own size): out of the chest, a little beyond the rim
  const far: Record<MoneyDir, [number, number]> = {
    L: [(-(it.x + it.w) / it.w) * 100 - 30, 0],
    R: [((rd.cols - it.x) / it.w) * 100 + 30, 0],
    U: [0, -(it.y + 1) * 100 - 30],
    D: [0, (rd.rows - it.y) * 100 + 30]
  }
  const [dx, dy] = far[it.dir]
  return {
    left: `${c.x}%`,
    top: `${c.y}%`,
    width: `${w}%`,
    height: `${c.h}%`,
    transform: out && !still ? `translate(${dx}%, ${dy}%)` : 'none',
    opacity: out ? (still ? 0 : 0) : 1,
    transition: still ? 'none' : out ? `transform ${SLIDE_MS}ms ease-in, opacity ${SLIDE_MS}ms ease-in` : 'none'
  }
}
const dirOf = (i: number): MoneyDir => current.value.items[i]?.dir ?? 'R'
const isBasket = (i: number) => current.value.items[i]?.kind === 'basket'
const imageOf = (i: number) => {
  const it = current.value.items[i] as MoneyItem
  return it.kind === 'basket' ? props.game.basket : (props.game.bags[(it.x + it.y + i) % props.game.bags.length] as string)
}
const dirText = (d: MoneyDir) => t(`app.adventure.chestOutDir${d}`)
const itemLabel = (i: number) => {
  const it = current.value.items[i]!
  const free = moneyFree(current.value, goneSet.value, i)
  const key = `app.adventure.chestOut${it.kind === 'basket' ? 'Basket' : 'Bag'}${free ? 'Free' : 'Blocked'}`
  return t(key, { dir: dirText(it.dir) })
}
const chestStyle = computed(() => ({ left: `${props.game.chestBox.x}%`, top: `${props.game.chestBox.y}%`, width: `${props.game.chestBox.w}%`, height: `${props.game.chestBox.h}%` }))
const scrollStyle = computed(() => {
  const s = current.value.scroll
  const c = moneyCell(props.game, current.value, s.x, s.y)
  return { left: `${c.x}%`, top: `${c.y}%`, width: `${c.w * 2}%`, height: `${c.h}%` }
})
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
          :aria-label="t('app.adventure.chestOutField')"
        )
          span(class="gm-chest" :style="chestStyle" aria-hidden="true")
            GameImage(:src="game.chest" :ratio="1" colour="#a98a5a" label="truhe")
          span(class="gm-scroll" :class="{ show: scrollShown }" :style="scrollStyle" aria-hidden="true")
            GameImage(:src="game.scroll" :ratio="480 / 220" colour="#e0cfa0" label="rolle")
          template(v-for="i in visible" :key="`${round}-${i}`")
            button(
              type="button"
              class="gm-item"
              :class="[`dir-${dirOf(i)}`, { wobble: wobble === i, shine: hinted === i, out: leaving.includes(i) }]"
              :data-item="i"
              :style="itemStyle(i)"
              :aria-label="itemLabel(i)"
              :disabled="phase !== 'play' || gone.includes(i)"
              @click="pull(i)"
              @keydown.left.prevent="arrow(i, -1)"
              @keydown.up.prevent="arrow(i, -1)"
              @keydown.right.prevent="arrow(i, 1)"
              @keydown.down.prevent="arrow(i, 1)"
            )
              span(class="gm-pic" aria-hidden="true")
                GameImage(:src="imageOf(i)" :ratio="isBasket(i) ? 2 : 1" :colour="isBasket(i) ? '#b8905a' : '#d9cdb0'" :label="isBasket(i) ? 'korb' : 'saeckchen'")
              span(class="gm-loopbox" aria-hidden="true")
                span(class="gm-loop" :style="{ transform: `rotate(${moneyTurn(dirOf(i))}deg)` }")
                  GameImage(:src="game.loop" :ratio="1" colour="#5a3a1a" label="schlaufe")
              span(v-if="badAt === i" class="gm-mark")
                GameMark(kind="bad")
          span(v-if="lit" class="gm-ok" aria-hidden="true")
            GameMark(kind="good")
      div(class="gm-bar")
        span(class="gm-keeper" aria-hidden="true")
          GameImage(:src="game.box" :ratio="400 / 300" colour="#a98a5a" label="kasten")
        p(class="gm-count" aria-live="polite") {{ countText }}
      div(class="gm-actions")
        AdvButton(tone="blau" small :disabled="phase !== 'play'" @click="again") {{ t('app.adventure.chestOutAgain') }}
        AdvButton(v-if="idle >= IDLE_SECONDS && phase === 'play'" tone="gold" small @click="helpMe") {{ t('app.adventure.chestOutHelp') }}
      p(class="gm-fb" role="status") {{ message }}
    GameDone(v-else :stars="stars" :text="t('app.adventure.chestOutDone')" @next="emit('done', stars)")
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
  background-color: #b8a888
  background-size: cover
  background-position: center

.gm-chest
  position: absolute
  display: block
  pointer-events: none

  :deep(.gi), :deep(img)
    height: 100%
    object-fit: contain

// the roll under the money: it shows when both fields over it are free (it is never touched)
.gm-scroll
  position: absolute
  display: flex
  align-items: center
  justify-content: center
  pointer-events: none
  opacity: 0
  transition: opacity 600ms ease

  &.show
    opacity: 1

  :deep(.gi)
    width: 92%

.gm-item
  position: absolute
  box-sizing: border-box
  display: block
  min-width: 44px
  min-height: 44px
  padding: 0
  border: 3px solid transparent
  border-radius: 10px
  background: transparent
  cursor: pointer
  font-family: inherit

  &:focus-visible
    outline: 3px solid #2f6b8a
    outline-offset: 1px

  &:disabled
    cursor: default

  &.out
    pointer-events: none

  &.shine
    border-color: #ffd86a
    box-shadow: 0 0 12px rgba(255, 220, 110, 0.95)
    animation: gm-pulse 1300ms ease-in-out infinite

  &.wobble
    animation: gm-wobble 420ms ease-in-out

.gm-pic
  position: absolute
  inset: 4%
  display: flex
  align-items: center
  justify-content: center
  pointer-events: none

  :deep(.gi), :deep(img)
    height: 100%
    width: 100%
    object-fit: contain

  :deep(.gi-stand)
    aspect-ratio: auto !important
    height: 100%

// the loop sits at the inner edge of the cell on the side where the thing goes out (the picture points right, the code turns it)
.gm-loopbox
  position: absolute
  inset: 0
  display: flex
  pointer-events: none

.gm-loop
  display: block
  flex: none
  height: 68%
  aspect-ratio: 1

  :deep(.gi), :deep(img)
    height: 100%
    width: 100%

  :deep(.gi-stand)
    aspect-ratio: auto !important
    height: 100%

.dir-R .gm-loopbox
  justify-content: flex-end
  align-items: center

.dir-L .gm-loopbox
  justify-content: flex-start
  align-items: center

.dir-U .gm-loopbox
  justify-content: center
  align-items: flex-start

.dir-D .gm-loopbox
  justify-content: center
  align-items: flex-end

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

.gm-bar
  display: flex
  align-items: center
  justify-content: center
  gap: 10px

.gm-keeper
  display: block
  width: 58px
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
  .gm-scroll
    transition: none

  .gm-item.shine, .gm-item.wobble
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
    transform: translateX(-5px)
  75%
    transform: translateX(5px)

@media (prefers-reduced-motion: reduce)
  .gm-scroll
    transition: none

  .gm-item.shine, .gm-item.wobble
    animation: none
</style>
