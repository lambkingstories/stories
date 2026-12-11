<script setup lang="ts">
/**
 * "Who is on turn, and what to do now" of the board games (Anton 12.12.2026, made plain the same day): a plate in the colour of the one on turn with
 * the figure, "<name> is on turn" in big letters and ONE clear instruction below it, always there (what has just happened is shown by a toast on the
 * board, never in place of the instruction). `note` is a small extra line (a warning). The slot replaces the instruction (the explanation of a sign).
 * Bonuses are not shown here: they have a fixed place beside the dice (`FamilyBonusSlot`).
 */
import { useI18n } from 'vue-i18n'
import MapToken from '@/components/molecules/map/MapToken.vue'

withDefaults(defineProps<{ name: string; index: number; image?: string; color?: string; hint?: string; note?: string; thinking?: boolean; yours?: boolean }>(), {
  image: undefined,
  color: undefined,
  hint: '',
  note: '',
  thinking: false,
  yours: true
})
const { t } = useI18n({ useScope: 'global' })
</script>

<template lang="pug">
  div(:class="['ftp', { 'is-yours': yours }]" :style="{ '--c': color || 'var(--fam-accent)' }" role="status" data-test="turn-plate")
    span(class="ftp-fig")
      MapToken(:index="index" :size="52" :image="image" :tint="color" disc :lit="yours")
    div(class="ftp-words")
      strong(class="ftp-name" data-test="turn-name") {{ name }}
      span(v-if="thinking" class="ftp-hint is-soft") {{ t('app.bigGames.familyFlow.thinking') }}
      template(v-else)
        slot
          span(v-if="hint" class="ftp-hint" data-test="turn-hint") {{ hint }}
        span(v-if="note" class="ftp-note" data-test="turn-note") {{ note }}
</template>

<style scoped lang="sass">
.ftp
  position: relative
  z-index: 6
  flex: none
  display: flex
  align-items: center
  gap: 10px
  box-sizing: border-box
  width: calc(100% - 16px)
  max-width: 34rem
  min-height: 68px
  margin: 6px auto 0
  padding: 6px 12px 6px 8px
  border: 3px solid var(--c)
  border-radius: 22px
  background: color-mix(in srgb, var(--c) 12%, var(--fam-card))
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)

.ftp-fig
  flex: none
  display: grid
  place-items: center

.ftp-words
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column
  gap: 2px
  text-align: left

.ftp-name
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.1
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap

// the instruction: dark and bold, it is the thing to read
.ftp-hint
  font-size: 1rem
  font-weight: 700
  line-height: 1.22

  &.is-soft
    color: var(--fam-muted)

.ftp-note
  font-size: 0.88rem
  font-weight: 700
  line-height: 1.2
  color: var(--fam-bad)

@media (orientation: landscape) and (max-height: 520px)
  .ftp
    min-height: 52px

  .ftp-name
    font-size: 1.1rem
</style>
