<script setup lang="ts">
/**
 * "Spielen": a main page of the tab bar and Lamby's own place (Anton 6.12.2026). At the very top the two free games, quiz and puzzle, each a box of its own, side by side
 * (Anton 8.12.2026). Below them the games of the child (Anton, 17.11.2026), three big picture cards, each one leads to a page of its own:
 *  - the family games first (quiz, puzzle, activity and the others),
 *  - then the adventure games (the big reward games; a free wish for one shows on the card),
 *  - and the mini games last (the small games of the stages; one opens with the three stars of its stage). Order and name: Anton 8.12.2026.
 * At the very bottom Lamby's stall (with her small carrot) and below it the statistics: who has won how often in which family game (Anton 6.12.2026).
 * Nothing lies one below the other any more (the old single page was eight thousand pixels long). This page is the tab "Spielen" (it was reached from "Me" before) and is reached from the games card of the start page.
 * The route name is still `app-gameroom` (so every old link arrives), the address is `/app/spiele`.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppHeader from '@/components/molecules/AppHeader.vue'
import ContinueGameCard from '@/components/molecules/ContinueGameCard.vue'
import LkCompanion from '@/components/atoms/LkCompanion.vue'
import LambiStall from '@/components/molecules/LambiStall.vue'
import GameWinsCard from '@/components/molecules/GameWinsCard.vue'
import { journeys } from '@/data/adventures'
import useAdventure from '@/use/useAdventure'
import useGameWishes from '@/use/useGameWishes'
import { rewardGames } from '@/utils/rewards'
import { prependBaseUrl } from '@/utils/function'
import { PREMIUM_TEASER } from '@/use/usePremium'
import { PUZZLE_UI } from '@/data/puzzleWords'
import { toLang } from '@/utils/lambiBrain'

const { t, locale } = useI18n({ useScope: 'global' })
const adv = useAdventure()
const wish = useGameWishes()

/** The two games that are free for everybody. */
const free = computed(() => [
  { key: 'quiz', to: 'app-family-quiz', title: t('app.family.hub_quiz') },
  { key: 'puzzle', to: 'app-family-puzzle', title: PUZZLE_UI[toLang(String(locale.value))].hub }
])

const bigOpen = computed(() => wish.states.value.filter((s) => s.open).length)
const stage = computed(() => rewardGames(journeys, adv.progressOf))
const stageOpen = computed(() => stage.value.filter((g) => g.open).length)

interface Room {
  key: 'adventure' | 'stage' | 'family'
  to: string
  title: string
  sub: string
  count: string
  symbol: string
  /** A free wish for an adventure game: the card glows and says so. */
  wish?: boolean
}

const rooms = computed<Room[]>(() => [
  {
    key: 'family',
    to: 'app-family',
    title: t('app.family.hubTitle'),
    sub: t('app.bigGames.rooms.familySub'),
    count: '',
    symbol: 'images/icons/kacheln/kachel-familie-c.webp'
  },
  {
    key: 'adventure',
    to: 'app-games-adventure',
    title: t('app.bigGames.title'),
    sub: t('app.bigGames.rooms.adventureSub'),
    count: t('app.bigGames.rooms.openOf', { n: bigOpen.value, total: wish.states.value.length }),
    symbol: 'images/icons/kacheln/kachel-bonus-c.webp',
    wish: wish.wishes.value.free > 0
  },
  {
    key: 'stage',
    to: 'app-games-stage',
    title: t('app.profile.stageGamesTitle'),
    sub: t('app.bigGames.rooms.stageSub'),
    count: t('app.bigGames.rooms.openOf', { n: stageOpen.value, total: stage.value.length }),
    symbol: 'images/icons/kacheln/kachel-mini-c.webp'
  }
])
</script>

<template lang="pug">
  div(class="app-page gr-page min-h-screen w-full")
    AppHeader
    div(class="gr-head")
      div
        h1(class="gr-title" data-test="games-title") {{ t('app.profile.playTitle') }}
        p(class="gr-subtitle") {{ t('app.profile.playSub') }}
      LkCompanion(class="gr-lamb" pose="zeigen" :size="92")
    div(class="gr-wrap")
      //- the game that was begun and left: one tap and it goes on
      ContinueGameCard
      div(class="gr-free" data-guide="games-free")
        router-link(v-for="g in free" :key="g.key" :to="{ name: g.to }" :class="['gr-box', 'gr-box--' + g.key]" :data-free="g.key")
          img(:src="prependBaseUrl(`images/familie/symbole/${g.key === 'puzzle' ? 'puzzle-2' : g.key}.webp`)" alt="" draggable="false")
          span(class="gr-box-name") {{ g.title }}
          span(v-if="PREMIUM_TEASER" class="gr-box-free") {{ t('app.bigGames.rooms.free') }}
      router-link(
        v-for="r in rooms"
        :key="r.key"
        :to="{ name: r.to }"
        :class="['gr-room', 'gr-room--' + r.key, { 'is-wish': r.wish }]"
        :data-room="r.key"
      )
        span(class="gr-art")
          img(:src="prependBaseUrl(r.symbol)" alt="" draggable="false")
        span(class="gr-text")
          span(class="gr-name") {{ r.title }}
          span(class="gr-sub") {{ r.sub }}
          span(v-if="r.wish" class="gr-wish")
            img(:src="prependBaseUrl('images/abenteuer/ui/stern-gold-1.webp')" alt="" draggable="false")
            span {{ t('app.bigGames.wishes', { n: wish.wishes.value.free }, wish.wishes.value.free) }}
          span(v-else-if="r.count" class="gr-count") {{ r.count }}
        span(class="gr-go" aria-hidden="true") ›
      //- Lamby's stall at the very bottom (her carrot is in it), and below it who has won how often
      LambiStall(part="scene" class="gr-stall" data-guide="games-stall")
      GameWinsCard(data-guide="games-wins")
</template>

<style scoped lang="sass">
.gr-head
  display: flex
  align-items: flex-end
  justify-content: space-between
  max-width: 760px
  margin: 0 auto
  padding: 0 20px
  min-height: 92px

.gr-title
  margin: 0
  font-weight: 800
  font-size: 1.9rem
  line-height: 1.1

.gr-subtitle
  margin: 2px 0 8px
  color: var(--lk-muted)
  font-size: 1rem
  max-width: 24rem

.gr-lamb
  margin-bottom: -6px

.gr-wrap
  max-width: 760px
  margin: 0 auto
  padding: 6px 16px calc(8rem + env(safe-area-inset-bottom, 0px))
  display: flex
  flex-direction: column
  gap: 14px

// the two free games: two boxes side by side, on every screen
.gr-free
  display: grid
  grid-template-columns: repeat(2, minmax(0, 1fr))
  gap: 14px

.gr-box
  --bx: #2f5fb0
  position: relative
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 8px
  min-height: clamp(150px, 42vw, 200px)
  padding: 26px 10px 14px
  border-radius: 26px
  background: var(--bx)
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.18), var(--lk-shadow)
  color: #fff
  text-align: center
  text-decoration: none
  -webkit-tap-highlight-color: transparent
  transition: transform 0.15s

  &:active
    transform: translateY(2px) scale(0.98)

  img
    width: clamp(78px, 24vw, 112px)
    height: clamp(78px, 24vw, 112px)
    object-fit: contain
    filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.3))

.gr-box--puzzle
  --bx: #a8567a

.gr-box-name
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.15

.gr-box-free
  position: absolute
  top: 8px
  right: 8px
  padding: 3px 10px
  border-radius: 999px
  background: #f3d27a
  color: #4a3608
  font-size: 0.8rem
  font-weight: 800

.gr-room
  --room-bg: #f6e3a8
  --room-ink: #4a3608
  display: flex
  align-items: center
  gap: 14px
  min-height: 132px
  padding: 14px 16px 14px 12px
  border-radius: 26px
  border: 1px solid rgba(0, 0, 0, 0.06)
  background: var(--room-bg)
  box-shadow: var(--lk-shadow)
  color: var(--room-ink)
  text-decoration: none
  -webkit-tap-highlight-color: transparent
  transition: transform 0.15s

  &:active
    transform: scale(0.98)

.gr-room--stage
  --room-bg: #cfe8e2
  --room-ink: #17453f

.gr-room--family
  --room-bg: #d3e2f7
  --room-ink: #17325f

.gr-room.is-wish
  border-color: #d4a83e
  box-shadow: 0 0 0 3px rgba(255, 214, 90, 0.5), var(--lk-shadow)

.gr-art
  flex: none
  display: grid
  place-items: center
  width: 96px
  height: 96px

  img
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.25))

.gr-text
  flex: 1 1 auto
  min-width: 0
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 3px

.gr-name
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.15

.gr-sub
  font-size: 0.98rem
  font-weight: 600
  line-height: 1.3
  opacity: 0.85

.gr-count
  margin-top: 4px
  padding: 3px 11px
  border-radius: 999px
  background: rgba(255, 255, 255, 0.7)
  font-size: 0.85rem
  font-weight: 800

.gr-wish
  display: inline-flex
  align-items: center
  gap: 6px
  margin-top: 4px
  padding: 3px 11px 3px 6px
  border-radius: 999px
  background: #fff4c4
  border: 1px solid #d4a83e
  color: #3d2c00
  font-size: 0.85rem
  font-weight: 800

  img
    width: 22px
    height: 22px
    object-fit: contain

.gr-go
  flex: none
  font-size: 2.2rem
  line-height: 1
  opacity: 0.55

@media (orientation: landscape) and (max-height: 450px)
  .gr-room
    min-height: 100px

  .gr-art
    width: 72px
    height: 72px

  .gr-box
    min-height: 120px

    img
      width: 64px
      height: 64px
</style>
