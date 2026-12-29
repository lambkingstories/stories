<script setup lang="ts">
/**
 * "Meine Bücher" in "Lesen": a place of its own below "Lambys Bibliothek" (Anton 29.12.2026: separate, not inside the library). What the family has (bought or free) stands
 * here, what was used last in front; a tap opens the book at once.
 */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BookListSkeleton from '@/components/molecules/BookListSkeleton.vue'
import LibraryRow from '@/components/molecules/LibraryRow.vue'
import useLibrary, { noteBookUsed, openRoute, type LibraryBook } from '@/use/useLibrary'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { mine, ready, failed, reload } = useLibrary()
/** The list could not be loaded and is asked for once more. */
const retrying = ref(false)
function retry() {
  retrying.value = true
  void Promise.resolve(reload()).finally(() => (retrying.value = false))
}

function openBook(b: LibraryBook) {
  noteBookUsed(b.id)
  void router.push(openRoute(b))
}
</script>

<template lang="pug">
  section(class="my-books" aria-labelledby="my-books-title")
    div(class="my-head")
      h2#my-books-title(class="my-title") {{ t('app.library.mine') }}
      button(v-if="mine.length" type="button" class="my-all" data-test="my-books-all" @click="router.push({ name: 'app-my-books' })") {{ t('app.library.showAll') }}
    LibraryRow(v-if="mine.length" :books="mine" @open="openBook")
    BookListSkeleton(v-else-if="!ready || retrying" class="my-wait" variant="grid" :count="3")
    template(v-else-if="failed")
      p(class="my-empty") {{ t('app.state.listFailTitle') }}
      button(type="button" class="my-all my-retry" data-test="my-books-retry" @click="retry") {{ t('app.state.listFailRetry') }}
    p(v-else class="my-empty") {{ t('app.library.mineEmpty') }}
</template>

<style scoped lang="sass">
.my-books
  overflow: hidden
  padding: 12px 0 16px
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-card)
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)

.my-head
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  min-height: 44px
  padding: 0 16px

.my-title
  margin: 0
  font-size: 1.6rem
  font-weight: 800
  line-height: 1.15

.my-all
  min-height: 44px
  padding: 0 4px
  border: none
  background: transparent
  color: var(--lk-accent)
  font: inherit
  font-size: 0.98rem
  font-weight: 700
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

.my-wait
  margin: 4px 16px 0

.my-retry
  margin: 0 12px

.my-empty
  margin: 4px 16px 4px
  color: var(--lk-muted)
</style>
