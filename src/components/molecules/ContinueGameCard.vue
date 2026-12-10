<script setup lang="ts">
/**
 * "Keep playing" (Anton 9.12.2026): the game that was played last and is not finished, one tap and it goes on. Shown on the page "Spielen"
 * (every game) and on the page of the family games (`family`: only those). Nothing is shown when no round is open.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { BIG_GAMES } from '@/data/bigGames'
import { journeys } from '@/data/adventures'
import { PUZZLE_UI } from '@/data/puzzleWords'
import { askResume, lastGame, type ContinueEntry } from '@/use/useContinue'
import { PREMIUM_TEASER, hasFeature, showUpsell } from '@/use/usePremium'
import useSfx from '@/use/useSfx'
import { prependBaseUrl } from '@/utils/function'
import { toLang } from '@/utils/lambiBrain'

const props = defineProps<{ family?: boolean }>()
const { t, locale } = useI18n({ useScope: 'global' })
const router = useRouter()
const { play } = useSfx()

interface Card {
  entry: ContinueEntry
  title: string
  image: string
  to: RouteLocationRaw
  plus: boolean
}

const symbol = (n: string) => `images/familie/symbole/${n}.webp`

function cardOf(entry: ContinueEntry): Card | null {
  const key = entry.key
  if (key === 'big') {
    const id = (entry.state as { id?: string }).id
    const game = BIG_GAMES.find((g) => g.id === id)
    return game ? { entry, title: t(`app.bigGames.${game.id}.title`), image: game.image, to: { name: 'app-big-game', params: { gameId: game.id } }, plus: false } : null
  }
  if (key === 'mini') {
    const s = entry.state as { journeyId?: string; stageId?: number }
    const stage = journeys.find((j) => j.id === s.journeyId)?.stages.find((x) => x.id === s.stageId)
    if (!stage) return null
    return { entry, title: stage.title, image: stage.image ?? symbol('quiz'), to: { name: 'app-adventure-stage', params: { journeyId: s.journeyId!, stageId: String(s.stageId) }, query: { free: '1' } }, plus: false }
  }
  if (key === 'sheep') return { entry, title: t('app.bigGames.sheepGame.hub'), image: symbol('sheep'), to: { name: 'app-family-sheep' }, plus: true }
  if (key === 'scouts') return { entry, title: t('app.bigGames.scoutGame.hub'), image: symbol('scouts'), to: { name: 'app-family-scouts' }, plus: true }
  if (key === 'board') return { entry, title: t('app.bigGames.familyFlow.boardName'), image: symbol('quiz'), to: { name: 'app-family-quiz' }, plus: false }
  if (key === 'quiz') return { entry, title: t('app.family.hub_quiz'), image: symbol('quiz'), to: { name: 'app-family-quiz' }, plus: false }
  if (key === 'puzzle') return { entry, title: PUZZLE_UI[toLang(String(locale.value))].hub, image: symbol('puzzle-3'), to: { name: 'app-family-puzzle' }, plus: false }
  const title = key === 'wortreise' ? t('app.bigGames.wortreise.hub') : t(`app.family.hub_${key}`)
  return { entry, title, image: symbol(key === 'bingo' ? 'bingo-2' : key), to: { name: `app-family-${key}` }, plus: true }
}

const card = computed<Card | null>(() => {
  const entry = lastGame()
  if (!entry || (props.family && (entry.key === 'big' || entry.key === 'mini'))) return null
  return cardOf(entry)
})

function go() {
  const c = card.value
  if (!c) return
  play('tap')
  if (c.plus && PREMIUM_TEASER && !hasFeature('family')) {
    showUpsell('family')
    return
  }
  askResume(c.entry.key)
  void router.push(c.to)
}
</script>

<template lang="pug">
  button(v-if="card" type="button" class="cg" data-test="continue-game" @click="go")
    img(class="cg-pic" :src="prependBaseUrl(card.image)" alt="" draggable="false")
    span(class="cg-text")
      span(class="cg-go") {{ t('app.family.resume') }}
      span(class="cg-name") {{ card.title }}
    span(class="cg-play" aria-hidden="true") ▶
</template>

<style scoped lang="sass">
.cg
  display: flex
  align-items: center
  gap: 12px
  width: 100%
  min-height: 80px
  padding: 10px 16px 10px 10px
  border: 0
  border-radius: 24px
  background: var(--lk-fill)
  color: var(--lk-on-color)
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.18), var(--lk-shadow)
  font: inherit
  text-align: left
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  transition: transform 0.15s

  &:active
    transform: translateY(2px) scale(0.98)

.cg-pic
  flex: none
  width: 64px
  height: 64px
  border-radius: 18px
  background: rgba(255, 255, 255, 0.85)
  object-fit: contain

.cg-text
  display: flex
  flex: 1
  flex-direction: column
  min-width: 0

.cg-go
  font-size: 1.3rem
  font-weight: 900
  line-height: 1.15

.cg-name
  overflow: hidden
  font-size: 1rem
  font-weight: 700
  opacity: 0.9
  text-overflow: ellipsis
  white-space: nowrap

.cg-play
  flex: none
  font-size: 1.3rem
</style>
