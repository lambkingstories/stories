<script setup lang="ts">
/**
 * The parents' switch for Lambi as a player (Anton 6.12.2026), on the parents' page behind the gate: whether she may play along in the family games
 * at all, and the highest level she may play. Without her as a player there is no card "Lambi plays along", no tip button and no game of the day.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambi from '@/use/useLambi'
import useLambiPlayer from '@/use/useLambiPlayer'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'
import { FIXED_LEVELS } from '@/utils/lambiBot'
import { toLang } from '@/utils/lambiBrain'

const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambiPlayer()
const mascot = useLambi()
const ui = computed(() => LAMBI_PLAY_UI[toLang(String(locale.value))])
</script>

<template lang="pug">
  //- (not while Lambi is switched off in the whole app: then she plays nowhere)
  div(v-if="mascot.enabled.value" class="lpc" data-test="lambi-parent")
    h3(class="lpc-h") {{ ui.parentTitle }}
    p(class="lpc-hint") {{ ui.parentAllowHint }}
    div(class="lpc-row")
      span(class="lpc-label") {{ ui.parentAllow }}
      div(class="lpc-btns" role="radiogroup" :aria-label="ui.parentAllow")
        button(type="button" role="radio" :aria-checked="lambi.allowed.value" :class="['lpc-btn', { 'is-on': lambi.allowed.value }]" data-test="lambi-allow-yes" @click="lambi.setAllowed(true)") {{ ui.yes }}
        button(type="button" role="radio" :aria-checked="!lambi.allowed.value" :class="['lpc-btn', { 'is-on': !lambi.allowed.value }]" data-test="lambi-allow-no" @click="lambi.setAllowed(false)") {{ ui.no }}
    div(v-if="lambi.allowed.value" class="lpc-row")
      span(class="lpc-label") {{ ui.parentMax }}
      div(class="lpc-btns" role="radiogroup" :aria-label="ui.parentMax")
        button(v-for="l in FIXED_LEVELS" :key="l" type="button" role="radio" :aria-checked="lambi.maxLevel.value === l" :class="['lpc-btn', { 'is-on': lambi.maxLevel.value === l }]" :data-test="`lambi-max-${l}`" @click="lambi.setMaxLevel(l)") {{ ui.levels[l] }}
</template>

<style scoped lang="sass">
.lpc
  padding: 16px
  border-radius: 20px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)

.lpc-h
  margin: 0 0 6px
  font-size: 1.05rem
  font-weight: 800

.lpc-hint
  margin: 0 0 12px
  color: var(--lk-muted)
  font-size: 0.92rem
  line-height: 1.4

.lpc-row
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: space-between
  gap: 8px 12px
  padding: 8px 0

.lpc-label
  font-weight: 700

.lpc-btns
  display: flex
  gap: 6px

.lpc-btn
  min-height: 44px
  padding: 0 16px
  border: 1.5px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-bg)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  cursor: pointer

  &.is-on
    border-color: var(--lk-accent)
    background: var(--lk-accent)
    color: var(--lk-on-color)

  &:focus-visible
    outline: 3px solid var(--lk-gold)
    outline-offset: 2px
</style>
