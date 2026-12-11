<script setup lang="ts">
/**
 * The fixed place of a bonus in the board games, beside the dice (Anton 12.12.2026: it must be clear whether one has a bonus, and where to use it).
 * Always there, in one of three states: `none` (grey: one has none; the line says how to get it), `have` (one has it, but it cannot be used right
 * now; the line says when), `ready` (golden and pulsing: tap it now). A tap emits `use` when ready, else `info` (the game then explains the bonus).
 */
withDefaults(defineProps<{ images: string[]; count?: number; title: string; sub: string; state: 'none' | 'have' | 'ready' }>(), { count: undefined })
const emit = defineEmits<{ use: []; info: [] }>()
</script>

<template lang="pug">
  button(type="button" :class="['fbs', 'is-' + state]" :aria-label="title + ': ' + sub" @click="state === 'ready' ? emit('use') : emit('info')")
    span(class="fbs-icon")
      img(v-for="(src, i) in images" :key="i" :src="src" alt="" draggable="false")
      b(v-if="count !== undefined" class="fbs-count") {{ count }}
    span(class="fbs-words")
      strong(class="fbs-title") {{ title }}
      span(class="fbs-sub") {{ sub }}
</template>

<style scoped lang="sass">
.fbs
  flex: 0 1 auto
  display: flex
  align-items: center
  gap: 8px
  box-sizing: border-box
  min-width: 0
  max-width: 100%
  min-height: 60px
  padding: 6px 12px 6px 8px
  border: 3px solid color-mix(in srgb, var(--fam-ink) 18%, transparent)
  border-radius: 18px
  background: color-mix(in srgb, var(--fam-card) 88%, transparent)
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)
  font: inherit
  text-align: left
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

.fbs-icon
  position: relative
  flex: none
  display: flex
  align-items: center
  gap: 2px

  img
    width: 38px
    height: 38px
    border-radius: 8px
    object-fit: contain

  img + img
    margin-left: 0

.fbs-count
  position: absolute
  right: -8px
  bottom: -6px
  min-width: 22px
  padding: 0 5px
  border-radius: 11px
  background: var(--fam-ink)
  color: var(--fam-card)
  font-size: 0.95rem
  font-weight: 800
  line-height: 22px
  text-align: center

.fbs-words
  display: flex
  flex-direction: column
  min-width: 0

.fbs-title
  font-size: 1rem
  font-weight: 800
  line-height: 1.1

.fbs-sub
  font-size: 0.8rem
  font-weight: 700
  line-height: 1.15
  color: var(--fam-muted)

// none: grey, nothing to use
.fbs.is-none
  .fbs-icon img
    filter: grayscale(1)
    opacity: 0.45

  .fbs-title
    color: var(--fam-muted)

// ready: golden, "tap me now"
.fbs.is-ready
  border-color: var(--fam-gold)
  background: color-mix(in srgb, var(--fam-gold) 30%, var(--fam-card))

  .fbs-sub
    color: var(--fam-ink)

  .fbs-count
    background: var(--fam-gold)
    color: var(--fam-on-gold)

// little room (a small phone with Lamby at the table): the picture above, the words below
@container (max-width: 175px)
  .fbs
    flex-direction: column
    gap: 3px
    min-height: 0
    padding: 5px 6px
    text-align: center

  .fbs-icon img
    width: 30px
    height: 30px

  .fbs-count
    right: -12px
    bottom: -4px
    min-width: 20px
    line-height: 20px
    font-size: 0.85rem

  .fbs-title
    font-size: 0.9rem

  .fbs-sub
    font-size: 0.72rem

@media (prefers-reduced-motion: no-preference)
  .fbs.is-ready
    animation: fbs-pulse 1.2s ease-in-out infinite

@keyframes fbs-pulse
  50%
    transform: scale(1.05)
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--fam-gold) 45%, transparent), var(--fam-shadow)
</style>
