<script setup lang="ts">
/**
 * Two pages with the same look (Anton 29.12.2026: kept apart): "Lambys Bibliothek" with the books to discover (a tap opens the page of the book, `AppLibraryBookView`), and,
 * with `family`, "Meine Bücher" with what the family has (a tap opens the book at once). No price and no buy button: one quiet line leads the parents to their page.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BookListError from '@/components/molecules/BookListError.vue'
import BookListSkeleton from '@/components/molecules/BookListSkeleton.vue'
import ContentLanguageSwitch from '@/components/molecules/ContentLanguageSwitch.vue'
import LibraryCard from '@/components/molecules/LibraryCard.vue'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import useAskedBook from '@/use/useAskedBook'
import useLibrary, { isMine, noteBookUsed, openRoute, type LibraryBook, type LibraryFilter } from '@/use/useLibrary'
import { goBackToOrigin } from '@/utils/navBack'

const props = defineProps<{ family?: boolean }>()
/** The page "Meine Bücher". */
const own = props.family === true
const { t } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const { mine, fresh, flagBooks, ready, failed, reload } = useLibrary()
// a book of "New for you" leads here with `?book=<id>` (see `useAskedBook`)
const askedId = String(route.query.book ?? '')
const { asked } = useAskedBook()
// the book that was asked for belongs to the family already: it stands on the other page (after the hook above, which takes the sign from the address)
onMounted(() => {
  if (own || !askedId) return
  const stop = watch(
    () => mine.value.some((b) => b.id === askedId),
    (there) => {
      if (!there) return
      void Promise.resolve().then(() => stop())
      void router.replace({ name: 'app-my-books', query: { book: askedId } })
    },
    { immediate: true }
  )
})

const KINDS: LibraryFilter[] = ['all', 'picture', 'coloring']
// the choice stays with this place in the history: coming back from a book, the child finds the same books again
const wanted = String((window.history.state as { libraryKind?: unknown } | null)?.libraryKind ?? route.query.kind ?? '')
const kind = ref<LibraryFilter>(KINDS.includes(wanted as LibraryFilter) ? (wanted as LibraryFilter) : 'all')
function choose(k: LibraryFilter) {
  kind.value = k
  window.history.replaceState({ ...window.history.state, libraryKind: k }, '')
}
const ofKind = (list: LibraryBook[]) => list.filter((b) => kind.value === 'all' || b.kind === kind.value)

interface Group {
  id: string
  title: string
  books: LibraryBook[]
}
/** The new books by kind and age, so that a child finds the ones that fit. */
function byKind(list: LibraryBook[]): Group[] {
  const groups: Group[] = []
  for (const b of list) {
    const id = b.kind === 'picture' ? 'picture' : `coloring-${b.age ?? ''}`
    const title = b.kind === 'picture' ? t('app.library.kind_picture') : [t('app.library.kind_coloring'), b.age ? t('app.read.coloringAge_' + b.age) : ''].filter(Boolean).join(' · ')
    const known = groups.find((g) => g.id === id)
    if (known) known.books.push(b)
    else groups.push({ id, title, books: [b] })
  }
  return groups
}
const onlySquare = (g: Group) => g.books.every((b) => b.ratio >= 0.9)
/** The coloring books come from the server: they may still be on their way, or it could not be reached. */
const retrying = ref(false)
function retry() {
  retrying.value = true
  void Promise.resolve(reload()).finally(() => (retrying.value = false))
}
const waiting = computed(() => (!ready.value || retrying.value) && kind.value !== 'picture')
const missing = computed(() => failed.value && !retrying.value && kind.value !== 'picture')
const books = computed(() => ofKind(own ? mine.value : fresh.value))
const groups = computed<Group[]>(() => (own ? (books.value.length ? [{ id: 'mine', title: '', books: books.value }] : []) : byKind(books.value)))
const empty = computed(() => {
  if (own) return t('app.library.mineEmpty')
  return t(ofKind(mine.value).length ? 'app.library.allMine' : 'app.library.none')
})

function openBook(b: LibraryBook) {
  if (isMine(b)) {
    noteBookUsed(b.id)
    void router.push(openRoute(b))
  } else void router.push({ name: 'app-library-book', params: { bookId: b.id } })
}
</script>

<template lang="pug">
  div(class="library-page")
    LkPageHead(:title="t(own ? 'app.library.mine' : 'app.library.title')" :subtitle="t(own ? 'app.library.mineSub' : 'app.library.sub')" pose="lesen" @back="goBackToOrigin(router, { name: 'app-read' })")
      template(#tools)
        ContentLanguageSwitch(:books="flagBooks")

    main(class="library-body")
      div(class="library-kinds" role="radiogroup" :aria-label="t('app.library.kinds')")
        button(
          v-for="k in KINDS"
          :key="k"
          type="button"
          role="radio"
          :aria-checked="kind === k"
          :class="['library-kind', { 'is-on': kind === k }]"
          :data-kind="k"
          @click="choose(k)"
        ) {{ t('app.library.kind_' + k) }}

      section(class="library-part" :data-part="own ? 'mine' : 'fresh'")
        h2(v-if="!own" class="library-title") {{ t('app.library.discover') }}
        template(v-for="g in groups" :key="g.id")
          h3(v-if="g.title" class="library-group") {{ g.title }}
          ul(:class="['library-grid', { 'is-square': onlySquare(g) }]" :data-group="g.id")
            li(v-for="b in g.books" :key="b.id" :data-book-id="b.id")
              LibraryCard(:book="b" :asked="asked === b.id" @open="openBook")
        BookListSkeleton(v-if="waiting" variant="grid" :count="3")
        template(v-else-if="!groups.length && !missing")
          p(class="library-empty") {{ empty }}
          button(v-if="own" type="button" class="lk-btn library-to" data-test="to-library" @click="router.push({ name: 'app-library' })") {{ t('app.library.slideButton') }}
      BookListError(v-if="missing" class="library-error" @retry="retry")

      button(v-if="!own" type="button" class="library-parents" data-test="library-parents" @click="router.push({ name: 'app-buy-books' })") {{ t('app.library.parentsLine') }}
</template>

<style scoped lang="sass">
button
  -webkit-tap-highlight-color: transparent
  font-family: inherit

.library-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px))

.library-body
  max-width: 980px
  margin: 0 auto
  padding: 12px 16px 0

.library-kinds
  display: flex
  flex-wrap: wrap
  gap: 8px

.library-kind
  min-height: 44px
  padding: 8px 16px
  border: 2px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 1rem
  font-weight: 700
  cursor: pointer

  &.is-on
    border-color: var(--lk-accent)
    background: var(--lk-accent)
    color: var(--lk-on-accent)

.library-part
  margin-top: 22px

.library-title
  margin: 0 0 12px
  font-size: 1.35rem
  font-weight: 800

.library-group
  margin: 18px 0 10px
  color: var(--lk-muted)
  font-size: 1.05rem
  font-weight: 700

.library-title + .library-group
  margin-top: 0

.library-grid
  list-style: none
  margin: 0
  padding: 0
  display: grid
  grid-template-columns: repeat(3, minmax(0, 1fr))
  gap: 20px 14px

  &.is-square
    --lib-stand: 1

.library-empty
  margin: 0
  color: var(--lk-muted)
  font-size: 1.05rem

.library-to
  margin-top: 16px

.library-error
  margin-top: 22px

.library-parents
  display: block
  min-height: 48px
  margin: 26px auto 0
  padding: 0 16px
  border: none
  background: transparent
  color: var(--lk-muted)
  font-size: 1rem
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer

// a very narrow phone: two books side by side, so that the names stay readable
@media (max-width: 339px)
  .library-grid
    grid-template-columns: repeat(2, minmax(0, 1fr))

@media (min-width: 720px)
  .library-body
    padding: 12px 28px 0

  .library-grid
    grid-template-columns: repeat(5, minmax(0, 1fr))
    gap: 26px 20px
</style>
