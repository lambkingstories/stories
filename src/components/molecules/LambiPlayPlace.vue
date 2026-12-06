<script setup lang="ts">
/**
 * Lambi's place on the page "Spielen" (Anton 6.12.2026), below her stall: her game of the day (another one every day, no duty and nothing is lost when
 * the child does not come), her trophy shelf (how the rounds with her ended), what her stall has got for the rounds played with her, and the game the
 * child likes to play most. Everything is kept on the device. The parents can switch her off as a player: then only the favourite game is shown.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import useLambiPlayer from '@/use/useLambiPlayer'
import useSfx from '@/use/useSfx'
import { LAMBI_GAMES, LAMBI_PLAY_UI, gameOfDay, stallThings, type LambiGameId } from '@/data/lambiPlay'
import { familySymbol } from '@/components/molecules/family/familyGames'
import { toLang } from '@/utils/lambiBrain'
import { prependBaseUrl } from '@/utils/function'

const { t, locale } = useI18n({ useScope: 'global' })
const router = useRouter()
const lambi = useLambiPlayer()
const { play } = useSfx()
const lang = computed(() => toLang(String(locale.value)))
const ui = computed(() => LAMBI_PLAY_UI[lang.value])

const NAME: Record<LambiGameId, string> = { memory: 'app.family.hub_memory', quiz: 'app.family.hub_quiz', order: 'app.family.hub_order', wortreise: 'app.bigGames.wortreise.hub' }
const today = gameOfDay()
const fav = computed(() => LAMBI_GAMES.find((g) => g.id === lambi.favourite.value) ?? null)

const stats = computed(() => lambi.stats.value)
const shelf = computed(() => [
  { key: 'child', label: ui.value.shelfYou, n: stats.value.child },
  { key: 'lambi', label: ui.value.shelfLambi, n: stats.value.lambi },
  { key: 'tie', label: ui.value.shelfTie, n: stats.value.tie },
  { key: 'together', label: ui.value.shelfTogether, n: stats.value.together }
])
const things = computed(() => stallThings(lambi.rounds.value))
const thingsLine = computed(() => {
  const next = things.value.next
  return next ? ui.value.thingsNext.replace('{n}', String(next.rounds - lambi.rounds.value)).replace('{thing}', next.name[lang.value]) : ui.value.thingsAll
})

/** To the game of the day: Lambi sits down at the table (if she was not asked to play yet). */
function playToday() {
  void play('tap')
  if (!lambi.on.value) lambi.setMode('versus')
  void router.push({ name: today.route })
}
function playFav() {
  void play('tap')
  if (fav.value) void router.push({ name: fav.value.route })
}
</script>

<template lang="pug">
  div(class="lpp" data-test="lambi-place")
    //- her game of the day
    section(v-if="lambi.allowed.value" class="lpp-card lpp-day" data-test="lambi-day")
      img(class="lpp-symbol" :src="familySymbol(today.id)" alt="" draggable="false")
      div(class="lpp-text")
        span(class="lpp-kicker") {{ ui.dayTitle }}
        span(class="lpp-name" data-test="lambi-day-name") {{ t(NAME[today.id]) }}
      button(type="button" class="lpp-go" data-test="lambi-day-go" @click="playToday") {{ ui.dayGo }}

    //- her trophy shelf
    section(v-if="lambi.allowed.value" class="lpp-card" data-test="lambi-shelf")
      div(class="lpp-head")
        img(class="lpp-cup" :src="prependBaseUrl('images/icons/navi/pokal.webp')" alt="" draggable="false")
        h2(class="lpp-title") {{ ui.shelfTitle }}
      p(v-if="!lambi.rounds.value" class="lpp-line") {{ ui.shelfEmpty }}
      dl(v-else class="lpp-shelf")
        div(v-for="s in shelf" :key="s.key" class="lpp-cell")
          dd(class="lpp-n" :data-test="`shelf-${s.key}`") {{ s.n }}
          dt(class="lpp-label") {{ s.label }}
      //- what her stall has got for the rounds
      p(class="lpp-line lpp-things" data-test="lambi-things")
        strong {{ ui.thingsTitle }}:
        |  {{ thingsLine }}
      ul(v-if="things.have.length" class="lpp-have")
        li(v-for="th in things.have" :key="th.id") {{ th.name[lang] }}

    //- what the child likes to play most
    section(v-if="fav" class="lpp-card lpp-day" data-test="lambi-fav")
      img(class="lpp-symbol" :src="familySymbol(fav.id)" alt="" draggable="false")
      div(class="lpp-text")
        span(class="lpp-kicker") {{ ui.favTitle }}
        span(class="lpp-name") {{ t(NAME[fav.id]) }}
      button(type="button" class="lpp-go" data-test="lambi-fav-go" @click="playFav") {{ t('app.family.start') }}
</template>

<style scoped lang="sass">
.lpp
  display: flex
  flex-direction: column
  gap: 14px

.lpp-card
  padding: 16px
  border-radius: 24px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  box-shadow: var(--lk-shadow)

.lpp-day
  display: grid
  grid-template-columns: 72px 1fr
  grid-template-areas: 'symbol text' 'go go'
  align-items: center
  gap: 10px 14px

.lpp-symbol
  grid-area: symbol
  width: 72px
  height: 72px
  object-fit: contain

.lpp-text
  grid-area: text
  display: flex
  flex-direction: column
  gap: 2px
  min-width: 0

.lpp-kicker
  font-size: 0.82rem
  font-weight: 700
  letter-spacing: 0.04em
  text-transform: uppercase
  color: var(--lk-muted)

.lpp-name
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.15
  color: var(--lk-text)

.lpp-go
  grid-area: go
  min-height: 52px
  padding: 0 18px
  border: 0
  border-radius: 999px
  background: var(--lk-accent)
  color: var(--lk-on-color)
  font: inherit
  font-weight: 800
  font-size: 1.05rem
  cursor: pointer
  touch-action: manipulation

  &:focus-visible
    outline: 3px solid var(--lk-gold)
    outline-offset: 2px

.lpp-head
  display: flex
  align-items: center
  gap: 10px

.lpp-cup
  width: 40px
  height: 40px
  object-fit: contain

.lpp-title
  margin: 0
  font-size: 1.15rem
  font-weight: 800
  color: var(--lk-text)

.lpp-shelf
  display: grid
  grid-template-columns: repeat(4, 1fr)
  gap: 8px
  margin: 12px 0 0

.lpp-cell
  display: flex
  flex-direction: column
  align-items: center
  padding: 10px 4px
  border-radius: 16px
  background: var(--lk-bg)

.lpp-n
  margin: 0
  font-size: 1.5rem
  font-weight: 800
  color: var(--lk-accent)

.lpp-label
  font-size: 0.8rem
  color: var(--lk-muted)
  text-align: center

.lpp-line
  margin: 10px 0 0
  color: var(--lk-muted)
  font-size: 0.98rem

.lpp-have
  display: flex
  flex-wrap: wrap
  gap: 6px
  margin: 8px 0 0
  padding: 0
  list-style: none

  li
    padding: 4px 12px
    border-radius: 999px
    background: var(--lk-bg)
    color: var(--lk-text)
    font-size: 0.9rem
    font-weight: 600
</style>
