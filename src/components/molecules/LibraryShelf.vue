<script setup lang="ts">
/**
 * "Lambys Bibliothek" at the very top of "Lesen" (Anton 29.12.2026): the books to discover stand here, a tap leads to the page of the book (look inside, listen); the whole
 * library is one tap away. What the family has is NOT in here: "Meine Bücher" is a place of its own right below (`MyBooksShelf`).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import LibraryRow from '@/components/molecules/LibraryRow.vue'
import useLibrary, { type LibraryBook } from '@/use/useLibrary'
import { prependBaseUrl } from '@/utils/function'

/** So many books of each kind stand here (picture books first, then coloring books); the rest is in the library. */
const PER_KIND = 4

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { fresh, ready, failed } = useLibrary()
const shown = computed(() => (['picture', 'coloring'] as const).flatMap((k) => fresh.value.filter((b) => b.kind === k).slice(0, PER_KIND)))
const head = prependBaseUrl('images/lesen/buecher-lesen.webp')

const openBook = (b: LibraryBook) => void router.push({ name: 'app-library-book', params: { bookId: b.id } })
const toLibrary = () => void router.push({ name: 'app-library' })
</script>

<template lang="pug">
  section(class="lib-shelf" :aria-label="t('app.library.title')")
    button(type="button" class="lib-head" data-test="library-open" @click="toLibrary")
      img(:src="head" alt="" draggable="false" decoding="async")
      span(class="lib-head-text")
        span(class="lib-head-title") {{ t('app.library.title') }}
        ZIconography(name="chevron-right" :size="26")
    div(class="lib-body")
      div(class="lib-row-head")
        h2(class="lib-row-title") {{ t('app.library.discover') }}
        button(type="button" class="lib-all" data-test="library-all" @click="toLibrary") {{ t('app.library.showAll') }}
      LibraryRow(v-if="shown.length" :books="shown" @open="openBook")
      p(v-else-if="ready && !failed" class="lib-empty") {{ t('app.library.allMine') }}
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

.lib-empty
  margin: 4px 16px 14px
  color: var(--lk-muted)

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
</style>
