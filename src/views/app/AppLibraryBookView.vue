<script setup lang="ts">
/**
 * One book of "Lambys Bibliothek", as the child sees it (the same page for picture books and coloring books): the cover, what it is about, "look inside" and a sample to
 * listen to. A book of one's own is opened from here, too. No price: "Für Eltern" leads to the page for parents, which asks the parental gate first.
 */
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import useBookSample from '@/use/useBookSample'
import useLibrary, { isMine, noteBookUsed, openRoute } from '@/use/useLibrary'
import useLookedInside from '@/use/useLookedInside'
import { storeBookEdition, storeBooks } from '@/data/storeBooks'
import type { ApiBook } from '@/types/apiBook'
import { coloringVoice, pictureVoice } from '@/utils/bookVoice'
import { coloringPagesOfBook } from '@/utils/coloringBook'
import { goBackToOrigin } from '@/utils/navBack'
import { onImgFallback } from '@/utils/placeholder'

const { t, locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const bookId = String(route.params.bookId)
const { bookOf, lang, ready, loadBook } = useLibrary()
const looked = useLookedInside()
const book = computed(() => bookOf(bookId))
const mine = computed(() => !!book.value && isMine(book.value))

const facts = computed(() => {
  const b = book.value
  if (!b) return []
  return [
    t(b.kind === 'picture' ? 'app.library.factPicture' : 'app.library.factColoring'),
    b.age ? t('app.read.coloringAge_' + b.age) : '',
    b.total ? t(b.kind === 'picture' ? 'app.library.pages' : 'app.read.pictures', { n: b.total }) : '',
    b.voice ? t('app.library.voice') : ''
  ].filter(Boolean)
})

// ── the sample to listen to ──────────────────────────────────────────────────────────────
const { playing, play, stop } = useBookSample()
/** The whole coloring book (the list holds the words of the pages only sometimes). */
const loaded = ref<ApiBook | null>(null)
onMounted(async () => {
  if (storeBooks.some((b) => b.id === bookId)) return
  loaded.value = ((await loadBook(bookId)) as ApiBook | undefined) ?? null
})
const sample = computed<string[]>(() => {
  const b = book.value
  if (!b?.voice) return []
  if (b.kind === 'picture') {
    const own = storeBooks.find((x) => x.id === b.id)
    return own ? storeBookEdition(own, lang.value).sample.map((n) => pictureVoice(b.id, lang.value, n)).filter((s): s is string => !!s) : []
  }
  const first = loaded.value ? coloringPagesOfBook(loaded.value, lang.value)[0] : undefined
  const src = first ? coloringVoice(b.id, lang.value, first.title, first.text) : null
  return src ? [src] : []
})

function lookInside() {
  const b = book.value
  if (!b) return
  stop()
  looked.note(b.id)
  void router.push(b.kind === 'picture' ? { name: 'app-book-preview', params: { bookId: b.id } } : openRoute(b))
}
function listen() {
  if (playing.value) return stop()
  looked.note(bookId)
  play(sample.value)
}
function open() {
  const b = book.value
  if (!b) return
  stop()
  noteBookUsed(b.id)
  void router.push(openRoute(b))
}
function toParents() {
  stop()
  void router.push({ name: 'app-buy-books', query: { book: bookId } })
}
</script>

<template lang="pug">
  div(class="lbk-page")
    LkPageHead(:title="book ? book.title : t('app.library.title')" :lamb="false" @back="goBackToOrigin(router, { name: 'app-library' })")

    main(v-if="book" class="lbk-body")
      img(:class="['lbk-cover', { 'is-tall': book.ratio < 0.9 }]" :src="book.cover" :alt="book.title" draggable="false" :style="{ aspectRatio: String(book.ratio) }" @error="onImgFallback")
      div(class="lbk-info")
        p(v-if="book.text" class="lbk-text") {{ book.text }}
        p(class="lbk-facts") {{ facts.join(' · ') }}
        div(class="lbk-actions")
          button(v-if="mine" type="button" class="lk-btn lk-btn--full" data-test="lbk-open" @click="open")
            span {{ t(book.kind === 'picture' ? 'app.library.read' : 'app.library.paint') }}
          button(v-else-if="book.inside" type="button" class="lk-btn lk-btn--full" data-test="lbk-look" @click="lookInside")
            span {{ book.trial > 1 ? t('app.library.trialPaint', { n: book.trial }) : t('app.library.lookInside') }}
          button(v-if="!mine && sample.length" type="button" class="lk-btn lk-btn--outline lk-btn--full" data-test="lbk-sample" :aria-pressed="playing" @click="listen")
            ZIconography(v-if="!playing" name="headphones" :size="22")
            span {{ t(playing ? 'app.library.sampleStop' : 'app.library.sample') }}
        button(type="button" class="lbk-parents" data-test="lbk-parents" @click="toParents") {{ t('app.library.parents') }}
    p(v-else-if="ready" class="lbk-empty") {{ t('app.library.notFound') }}
</template>

<style scoped lang="sass">
.lbk-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px))

.lbk-body
  max-width: 980px
  margin: 0 auto
  padding: 12px 16px 0

.lbk-cover
  display: block
  width: min(62%, 300px)
  height: auto
  margin: 0 auto
  object-fit: cover
  border-radius: 16px
  background: var(--lk-surface-2)
  box-shadow: 0 14px 32px -14px rgba(0, 0, 0, 0.55)

  &.is-tall
    width: min(50%, 240px)

.lbk-info
  max-width: 460px
  margin: 18px auto 0

.lbk-text
  margin: 0
  font-size: 1.12rem
  line-height: 1.45
  text-align: center

.lbk-facts
  margin: 10px 0 0
  color: var(--lk-muted)
  font-size: 0.98rem
  text-align: center

.lbk-actions
  display: flex
  flex-direction: column
  gap: 12px
  margin-top: 18px

.lbk-parents
  display: block
  min-height: 48px
  margin: 10px auto 0
  padding: 0 20px
  border: none
  background: transparent
  color: var(--lk-muted)
  font: inherit
  font-size: 1.05rem
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.lbk-empty
  margin: 32px 16px
  color: var(--lk-muted)
  text-align: center

@media (min-width: 720px)
  .lbk-body
    display: flex
    align-items: center
    justify-content: center
    gap: 40px
    padding: 24px 28px 0

  .lbk-cover
    flex: none
    margin: 0

  .lbk-info
    margin: 0
</style>
