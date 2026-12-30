<script setup lang="ts">
/** One book of "Lambys Bibliothek": the cover (standing on one line, whatever its shape), its name and one short line. Never a price. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { isMine, type LibraryBook } from '@/use/useLibrary'
import { onImgFallback } from '@/utils/placeholder'

const props = defineProps<{ book: LibraryBook; asked?: boolean }>()
defineEmits<{ open: [book: LibraryBook] }>()
const { t } = useI18n({ useScope: 'global' })

const line = computed(() => {
  const b = props.book
  // a trial of more than one picture is said here (one picture to try is the rule and says nothing)
  if (!isMine(b) && b.trial > 1) return t('app.library.trial', { n: b.trial })
  if (!isMine(b)) return b.inside ? t('app.library.look') : ''
  if (b.kind === 'picture') return t('app.library.read')
  return b.done > 0 && b.total ? t('app.read.paintedOf', { done: b.done, total: b.total }) : t('app.library.paint')
})
</script>

<template lang="pug">
  button(type="button" :class="['lib-card', { 'is-mine': isMine(book), 'is-asked': asked }]" :aria-label="[book.title, line].filter(Boolean).join(', ')" @click="$emit('open', book)")
    span(class="lib-stand")
      img(:class="['lib-cover', { 'is-tall': book.ratio < 0.9 }]" :src="book.cover" alt="" loading="lazy" draggable="false" :style="{ aspectRatio: String(book.ratio) }" @error="onImgFallback")
      span(v-if="book.own === 'free'" class="lib-free") {{ t('app.library.free') }}
    span(class="lib-name lb-title") {{ book.title }}
    span(v-if="line" class="lib-line") {{ line }}
</template>

<style scoped lang="sass">
.lib-card
  display: flex
  flex-direction: column
  width: 100%
  min-width: 0
  padding: 0
  border: none
  border-radius: 14px
  background: transparent
  color: var(--lk-text)
  font: inherit
  text-align: left
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent
  transition: box-shadow 500ms ease

  &:active
    transform: translateY(1px)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 4px

  // the book that was asked for (from "New for you") shows a ring for a moment
  &.is-asked
    box-shadow: 0 0 0 5px var(--lk-bg), 0 0 0 8px var(--lk-accent)

// every cover stands on the same line: a square one is as wide as the card, an upright one as high as the place (`--lib-stand`: 1 where only square covers stand)
.lib-stand
  position: relative
  display: flex
  align-items: flex-end
  aspect-ratio: var(--lib-stand, 3 / 4)

.lib-cover
  display: block
  width: 100%
  height: auto
  max-height: 100%
  object-fit: cover
  border-radius: 10px
  background: var(--lk-surface-2)
  box-shadow: var(--lk-shadow)

.lib-free
  position: absolute
  left: 6px
  bottom: 6px
  padding: 2px 10px
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 0.8rem
  font-weight: 800
  box-shadow: 0 2px 6px rgba(20, 24, 32, 0.3)

.lib-name
  margin-top: 8px
  font-size: 1rem
  font-weight: 800
  line-height: 1.2
  display: -webkit-box
  -webkit-line-clamp: 3
  -webkit-box-orient: vertical
  overflow: hidden
  // two lines are always kept free, so that the lines under short names stand side by side
  min-height: 2.4em
  // a long word is broken, not cut off ("Weihnachtsgeschichte" is wider than a card on a phone)
  overflow-wrap: anywhere
  -webkit-hyphens: auto
  hyphens: auto

.lib-line
  margin-top: 2px
  color: var(--lk-accent)
  font-size: 0.9rem
  font-weight: 700
  line-height: 1.25
</style>
