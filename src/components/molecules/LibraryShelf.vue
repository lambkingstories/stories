<script setup lang="ts">
/**
 * "Lambys Bibliothek" at the very top of "Lesen" (Anton 29.12.2026): the family's own books stand on the shelf, a tap opens them; next to them the way to the new books,
 * and one quiet line for the parents. The whole library is one tap away.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import LibraryCard from '@/components/molecules/LibraryCard.vue'
import useLibrary, { noteBookUsed, openRoute, type LibraryBook } from '@/use/useLibrary'
import { prependBaseUrl } from '@/utils/function'

/** So many books stand on the shelf; the rest is in the library. */
const ON_SHELF = 6

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { mine, fresh, ready, failed } = useLibrary()
const shown = computed(() => mine.value.slice(0, ON_SHELF))
/** Two covers that make curious: a picture book and a coloring book. */
const teaser = computed(() => [fresh.value.find((b) => b.kind === 'picture'), fresh.value.find((b) => b.kind === 'coloring')].filter((b): b is LibraryBook => !!b))
const head = prependBaseUrl('images/lesen/buecher-lesen.webp')

function openBook(b: LibraryBook) {
  noteBookUsed(b.id)
  void router.push(openRoute(b))
}
/** `neu`: the new books stand first there. */
const toLibrary = (part?: 'neu') => void router.push(part ? { name: 'app-library', query: { part } } : { name: 'app-library' })
</script>

<template lang="pug">
  section(class="lib-shelf" :aria-label="t('app.library.title')")
    button(type="button" class="lib-head" data-test="library-open" @click="toLibrary()")
      img(:src="head" alt="" draggable="false" decoding="async")
      span(class="lib-head-text")
        span(class="lib-head-title") {{ t('app.library.title') }}
        ZIconography(name="chevron-right" :size="26")
    div(class="lib-body")
      div(class="lib-row-head")
        h2(class="lib-row-title") {{ t('app.library.mine') }}
        button(type="button" class="lib-all" data-test="library-all" @click="toLibrary()") {{ t('app.library.showAll') }}
      div(v-if="shown.length" class="lib-row")
        div(v-for="b in shown" :key="b.id" class="lib-slot")
          LibraryCard(:book="b" @open="openBook")
      p(v-else-if="ready && !failed" class="lib-empty") {{ t('app.library.mineEmpty') }}
      div(class="lib-board" aria-hidden="true")

      button(v-if="fresh.length" type="button" class="lib-discover" data-test="library-discover" @click="toLibrary('neu')")
        span(v-if="teaser.length" class="lib-fan" aria-hidden="true")
          img(v-for="b in teaser" :key="b.id" :src="b.cover" alt="" draggable="false")
        span(class="lib-discover-text")
          span(class="lib-discover-title") {{ t('app.library.discover') }}
          span(class="lib-discover-sub") {{ t('app.library.discoverSub') }}
        ZIconography(name="chevron-right" :size="24")
      button(type="button" class="lib-parents" data-test="library-parents" @click="router.push({ name: 'app-buy-books' })") {{ t('app.library.parentsLine') }}
</template>

<style scoped lang="sass">
button
  font-family: inherit
  color: inherit
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

.lib-shelf
  overflow: hidden
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-card)
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)

.lib-head
  position: relative
  display: block
  width: 100%
  height: 150px
  padding: 0
  border: none
  background: var(--lk-surface-2)

  > img
    display: block
    width: 100%
    height: 100%
    object-fit: cover
    object-position: 50% 30%

.lib-head-text
  position: absolute
  left: 0
  right: 0
  bottom: 0
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  padding: 34px 16px 10px
  background: linear-gradient(transparent, rgba(10, 34, 37, 0.86))
  color: #ffffff
  text-align: left

  :deep(.z-icon-outline)
    color: currentColor

.lib-head-title
  font-size: 1.6rem
  font-weight: 800
  line-height: 1.15

.lib-body
  padding: 12px 0 8px

.lib-row-head
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  padding: 0 16px

.lib-row-title
  margin: 0
  font-size: 1.15rem
  font-weight: 800

.lib-all
  min-height: 44px
  padding: 0 4px
  border: none
  background: transparent
  color: var(--lk-accent)
  font-size: 0.98rem
  font-weight: 700
  text-decoration: underline
  text-underline-offset: 3px

.lib-row
  display: flex
  gap: 14px
  padding: 4px 16px 10px
  overflow-x: auto
  scrollbar-width: none
  overscroll-behavior-x: contain

  &::-webkit-scrollbar
    display: none

.lib-slot
  flex: 0 0 104px

.lib-empty
  margin: 4px 16px 14px
  color: var(--lk-muted)

// the board the books stand on
.lib-board
  height: 6px
  margin: 0 0 12px
  background: var(--lk-gold)

.lib-discover
  display: flex
  align-items: center
  gap: 14px
  width: calc(100% - 32px)
  margin: 0 16px
  padding: 10px 14px
  border: none
  border-radius: 22px
  background: var(--lk-surface-2)
  text-align: left

.lib-fan
  display: flex
  flex: none

  img
    height: 62px
    width: auto
    border-radius: 6px
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3)

    & + img
      margin-left: -18px

.lib-discover-text
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column

.lib-discover-title
  font-size: 1.12rem
  font-weight: 800
  line-height: 1.2

.lib-discover-sub
  color: var(--lk-muted)
  font-size: 0.95rem

.lib-parents
  display: block
  min-height: 44px
  margin: 4px 0 0 12px
  padding: 0 8px
  border: none
  background: transparent
  color: var(--lk-muted)
  font-size: 0.95rem
  text-decoration: underline
  text-underline-offset: 3px

@media (min-width: 720px)
  .lib-head
    height: 220px

  .lib-slot
    flex-basis: 132px
</style>
