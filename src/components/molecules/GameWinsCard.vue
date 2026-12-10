<script setup lang="ts">
/**
 * The statistics on the page "Spielen", below Lamby's stall (Anton 6.12.2026: "eine allgemeine Info, wer wie oft in welchem Spiel gewonnen hat,
 * einfach als Statistik"): one line for every family game that has had a winner, with the names and how often each one has won (the most wins in
 * front). Everything is kept on the device (`useGameWins`). "Zurücksetzen" at the bottom forgets every win, after a question (Anton 8.12.2026).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import useGameWins, { type WinGame } from '@/use/useGameWins'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'
import { familySymbol } from '@/components/molecules/family/familyGames'
import { toLang } from '@/utils/lambiBrain'

const { t, locale } = useI18n({ useScope: 'global' })
const wins = useGameWins()
const ui = computed(() => LAMBI_PLAY_UI[toLang(String(locale.value))])
/** The question "really?" is shown. */
const asking = ref(false)
function clearAll() {
  wins.clear()
  asking.value = false
}
const NAME: Record<WinGame, string> = { sheep: 'app.bigGames.sheepGame.hub', scouts: 'app.bigGames.scoutGame.hub', memory: 'app.family.hub_memory', quiz: 'app.family.hub_quiz', order: 'app.family.hub_order', wortreise: 'app.bigGames.wortreise.hub', bingo: 'app.family.hub_bingo' }
</script>

<template lang="pug">
  section(class="gw" data-test="game-wins" aria-labelledby="gw-title")
    h2(id="gw-title" class="gw-title") {{ ui.winsTitle }}
    p(v-if="!wins.rows.value.length" class="gw-empty" data-test="wins-empty") {{ ui.winsEmpty }}
    ul(v-else class="gw-games")
      li(v-for="row in wins.rows.value" :key="row.game" class="gw-game" :data-test="`wins-${row.game}`")
        img(class="gw-symbol" :src="familySymbol(row.game)" alt="" draggable="false")
        div(class="gw-body")
          span(class="gw-name") {{ t(NAME[row.game]) }}
          ul(class="gw-players")
            li(v-for="(p, i) in row.players" :key="p.name" :class="['gw-player', { 'is-first': i === 0 }]")
              span(class="gw-who") {{ p.name }}
              span(class="gw-n") {{ p.wins }}
    div(v-if="wins.rows.value.length" class="gw-foot")
      button(v-if="!asking" type="button" class="gw-btn" data-test="wins-reset" @click="asking = true") {{ ui.winsReset }}
      template(v-else)
        span(class="gw-ask" role="alert") {{ ui.winsResetAsk }}
        div(class="gw-answers")
          button(type="button" class="gw-btn is-yes" data-test="wins-reset-yes" @click="clearAll") {{ ui.winsResetYes }}
          button(type="button" class="gw-btn" data-test="wins-reset-no" @click="asking = false") {{ ui.winsResetNo }}
</template>

<style scoped lang="sass">
.gw
  display: flex
  flex-direction: column
  gap: 12px
  padding: 16px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)

.gw-title
  margin: 0
  font-size: 1.2rem
  font-weight: 800

.gw-foot
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: flex-end
  gap: 10px
  padding-top: 12px
  border-top: 1px solid var(--lk-line)

.gw-ask
  flex: 1 1 12rem
  font-weight: 700
  font-size: 0.95rem
  line-height: 1.3

.gw-answers
  display: flex
  gap: 8px

.gw-btn
  min-height: 44px
  padding: 0 16px
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface-2)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  font-size: 0.92rem
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-yes
    background: var(--lk-accent)
    border-color: var(--lk-accent)
    color: var(--lk-on-accent)

.gw-empty
  margin: 0
  font-size: 0.95rem
  line-height: 1.4
  color: var(--lk-muted)

.gw-games
  display: flex
  flex-direction: column
  gap: 12px
  margin: 0
  padding: 0
  list-style: none

.gw-game
  display: flex
  align-items: flex-start
  gap: 12px

  & + &
    padding-top: 12px
    border-top: 1px solid var(--lk-line)

.gw-symbol
  flex: none
  width: 48px
  height: 48px
  object-fit: contain

.gw-body
  display: flex
  flex-direction: column
  gap: 6px
  min-width: 0
  flex: 1

.gw-name
  font-weight: 800
  font-size: 1rem

.gw-players
  display: flex
  flex-wrap: wrap
  gap: 6px 8px
  margin: 0
  padding: 0
  list-style: none

// a name with its number of wins; the one in front stands out
.gw-player
  display: inline-flex
  align-items: center
  gap: 8px
  max-width: 100%
  padding: 4px 6px 4px 12px
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface-2)
  font-size: 0.95rem

  &.is-first
    border-color: var(--lk-accent)

.gw-who
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap
  font-weight: 700

.gw-n
  flex: none
  display: grid
  place-items: center
  min-width: 26px
  height: 26px
  padding: 0 6px
  border-radius: 13px
  background: var(--lk-surface)
  font-weight: 800

  .is-first &
    background: var(--lk-accent)
    color: var(--lk-on-accent)
</style>
