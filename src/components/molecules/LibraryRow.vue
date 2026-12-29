<script setup lang="ts">
/** A row of books that stand on a golden board and can be pushed sideways ("Lambys Bibliothek" and "Meine Bücher" in "Lesen"). */
import LibraryCard from '@/components/molecules/LibraryCard.vue'
import type { LibraryBook } from '@/use/useLibrary'

defineProps<{ books: LibraryBook[] }>()
defineEmits<{ open: [book: LibraryBook] }>()
</script>

<template lang="pug">
  div(class="lib-row-wrap")
    div(class="lib-row")
      div(v-for="b in books" :key="b.id" class="lib-slot" :data-book-id="b.id")
        LibraryCard(:book="b" @open="$emit('open', b)")
    div(class="lib-board" aria-hidden="true")
</template>

<style scoped lang="sass">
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

// the board the books stand on
.lib-board
  height: 6px
  background: var(--lk-gold)

@media (min-width: 720px)
  .lib-slot
    flex-basis: 132px
</style>
