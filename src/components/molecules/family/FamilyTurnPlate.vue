<script setup lang="ts">
/**
 * "Who is on turn" of the board games, big and clear (Anton 12.12.2026: the small line was too weak): a plate in the colour of the one on turn, with
 * the figure, the name in big letters, what to do now (or what has just happened), and - in a row of their own - what this player has as an
 * advantage (blessings, courage ...). The slot replaces the line below the name (e.g. the explanation of a sign). A round button switches faster rounds.
 */
import { useI18n } from 'vue-i18n'
import MapToken from '@/components/molecules/map/MapToken.vue'

export interface TurnPerk {
  key: string
  /** The picture of the advantage (or a sign instead, when there is none) and how many of them there are (0: no number). */
  image: string
  glyph?: string
  count: number
  /** What it does, in words. */
  label: string
}

withDefaults(
  defineProps<{ name: string; index: number; image?: string; color?: string; hint?: string; news?: string; perks?: TurnPerk[]; thinking?: boolean; fast?: boolean; yours?: boolean }>(),
  { image: undefined, color: undefined, hint: '', news: '', perks: () => [], thinking: false, fast: false, yours: true }
)
const emit = defineEmits<{ speed: [] }>()
const { t } = useI18n({ useScope: 'global' })
</script>

<template lang="pug">
  div(:class="['ftp', { 'is-yours': yours }]" :style="{ '--c': color || 'var(--fam-accent)' }" role="status" data-test="turn-plate")
    div(class="ftp-main")
      span(class="ftp-fig")
        MapToken(:index="index" :size="56" :image="image" :tint="color" disc :lit="yours")
      div(class="ftp-words")
        strong(class="ftp-name" data-test="turn-name") {{ name }}
        span(v-if="thinking" class="ftp-hint") {{ t('app.bigGames.familyFlow.thinking') }}
        template(v-else)
          slot
            span(v-if="news" class="ftp-news" data-test="turn-news") {{ news }}
            span(v-else-if="hint" class="ftp-hint") {{ hint }}
      button(type="button" :class="['ftp-speed', { 'is-on': fast }]" :aria-pressed="fast" :aria-label="t('app.bigGames.familyFlow.faster')" data-test="speed" @click="emit('speed')")
        svg(viewBox="0 0 24 24" width="24" height="24" aria-hidden="true")
          path(d="M4 5l8 7-8 7V5Zm9 0l8 7-8 7V5Z" fill="currentColor")
    ul(v-if="perks.length" class="ftp-perks" data-test="turn-perks")
      li(v-for="p in perks" :key="p.key" class="ftp-perk")
        span(class="ftp-badge")
          img(v-if="p.image" :src="p.image" alt="" draggable="false")
          i(v-else class="ftp-glyph") {{ p.glyph }}
          b(v-if="p.count > 0") {{ p.count }}
        span(class="ftp-label") {{ p.label }}
    slot(name="actions")
</template>

<style scoped lang="sass">
.ftp
  position: relative
  z-index: 6
  flex: none
  box-sizing: border-box
  width: calc(100% - 16px)
  max-width: 34rem
  margin: 6px auto 0
  padding: 6px 10px 6px 8px
  border: 3px solid var(--c)
  border-radius: 22px
  background: color-mix(in srgb, var(--c) 14%, var(--fam-card))
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)

.ftp-main
  display: flex
  align-items: center
  gap: 10px
  min-height: 60px

.ftp-fig
  flex: none
  display: grid
  place-items: center

.ftp-words
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column
  gap: 1px
  text-align: left

.ftp-name
  font-size: 1.4rem
  font-weight: 800
  line-height: 1.1
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap

.ftp-hint, .ftp-news
  font-size: 1rem
  font-weight: 700
  line-height: 1.2

.ftp-hint
  color: var(--fam-muted)

.ftp-news
  color: var(--fam-ink)
  font-weight: 800

.ftp-speed
  flex: none
  display: grid
  place-items: center
  width: 44px
  height: 44px
  padding: 0
  border: 2px solid color-mix(in srgb, var(--fam-ink) 22%, transparent)
  border-radius: 50%
  background: var(--fam-card)
  color: var(--fam-muted)
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &.is-on
    border-color: var(--fam-gold)
    background: color-mix(in srgb, var(--fam-gold) 35%, var(--fam-card))
    color: var(--fam-ink)

.ftp-perks
  display: flex
  flex-wrap: wrap
  gap: 6px 14px
  margin: 4px 0 2px
  padding: 4px 4px 0
  border-top: 2px dashed color-mix(in srgb, var(--c) 40%, transparent)
  list-style: none

.ftp-perk
  display: flex
  align-items: center
  gap: 8px

.ftp-badge
  position: relative
  display: grid
  place-items: center
  width: 40px
  height: 40px
  border-radius: 50%
  background: var(--fam-card)
  box-shadow: 0 0 0 3px var(--fam-gold)

  img
    width: 30px
    height: 30px
    object-fit: contain

  b
    position: absolute
    right: -6px
    bottom: -6px
    min-width: 22px
    padding: 0 5px
    border-radius: 11px
    background: var(--fam-gold)
    color: var(--fam-on-gold)
    font-size: 0.95rem
    font-weight: 800
    line-height: 22px
    text-align: center

.ftp-glyph
  font-style: normal
  font-size: 1.4rem
  font-weight: 800
  line-height: 1
  color: var(--fam-ink)

.ftp-label
  font-size: 0.98rem
  font-weight: 800
  line-height: 1.2

@media (prefers-reduced-motion: no-preference)
  .ftp.is-yours .ftp-fig
    animation: ftp-bob 1.4s ease-in-out infinite

@keyframes ftp-bob
  50%
    transform: translateY(-3px)

@media (orientation: landscape) and (max-height: 520px)
  .ftp-main
    min-height: 48px

  .ftp-name
    font-size: 1.15rem
</style>
