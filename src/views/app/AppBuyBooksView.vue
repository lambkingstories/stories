<script setup lang="ts">
/**
 * "Bücher kaufen": the one place in the app where books have a price (Anton 29.12.2026), for the parents. The parental gate is asked once, when the page is opened;
 * nothing of it is to be seen before. `?book=<id>`: the book the parents come from stands on top. Bought books are listed at the end (open, save as PDF), together with
 * the printed books and "restore purchases".
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import useBookPdf from '@/use/useBookPdf'
import useColoringShelf from '@/use/useColoringShelf'
import useLibrary, { isMine, noteBookUsed, openRoute, type LibraryBook } from '@/use/useLibrary'
import { PLUS_TEST, setTestBook } from '@/use/usePremium'
import useParentalGate, { requireParent } from '@/use/useParentalGate'
import usePurchases, { shownPrice } from '@/use/usePurchases'
import { plusOffer } from '@/data/plus'
import { bookProductId } from '@/data/plusProducts'
import { STORE_BOOKS_URL, storeBooks } from '@/data/storeBooks'
import { goBackToOrigin, previousPath, stepBackThen } from '@/utils/navBack'
import { openExternal } from '@/utils/openExternal'
import { onImgFallback } from '@/utils/placeholder'

const { t } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const { books, bookOf, lang, fetchForTheRoad } = useLibrary()
const purchases = usePurchases()
const shelf = useColoringShelf()
const pdf = useBookPdf()

const back = () => goBackToOrigin(router, { name: 'app-library' })
/** The gate was passed: only now anything is shown. */
const open = ref(false)
let left = false
onMounted(async () => {
  purchases.resetPurchaseStatus()
  const passed = await requireParent()
  // (left with the back button of the phone while the question was open: the page on the screen now is another one)
  if (left) return
  if (passed) open.value = true
  else back()
})
onBeforeUnmount(() => {
  left = true
  if (!open.value) useParentalGate().cancel()
})

const askedId = String(route.query.book ?? '')
/** The book that is being bought or was bought last: what is said stands with it. */
const at = ref('')
const asked = computed(() => (askedId ? bookOf(askedId) : undefined))
/** (what has just been bought keeps its place in the list, so that the parents see what happened) */
const toBuy = computed(() => books.value.filter((b) => (!isMine(b) || b.id === at.value) && b.digital && b.id !== asked.value?.id))
const owned = computed(() => books.value.filter((b) => b.own === 'owned' && b.id !== asked.value?.id && b.id !== at.value))

// the prices come from the store of this country, one after the other (never a wrong amount in between, see `shownPrice`)
watch(
  () => (open.value ? [asked.value, ...toBuy.value].filter((b): b is LibraryBook => !!b && b.digital && !isMine(b)).map((b) => b.id) : []),
  async (ids) => {
    for (const id of ids) await purchases.loadBookPrice(id)
  },
  { immediate: true }
)
/** (the number written here is only seen in the browser; in the app the store says the price) */
const pagePrice = (b: LibraryBook) => (b.kind === 'picture' ? (storeBooks.find((x) => x.id === b.id)?.digital?.price ?? '') : plusOffer.book)
const priceOf = (b: LibraryBook) => shownPrice(bookProductId(b.id), pagePrice(b), t('app.plus.priceLoading'))
const kindLine = (b: LibraryBook) =>
  b.kind === 'picture' ? t('app.library.factPicture') : [t('app.library.factColoring'), b.age ? t('app.read.coloringAge_' + b.age) : ''].filter(Boolean).join(' · ')
const whatLine = (b: LibraryBook) => (b.kind === 'picture' ? t('app.library.whatPicture') : t(b.voice ? 'app.library.whatColoringVoice' : 'app.library.whatColoring', { n: b.total }))

/** In the browser there is no store (the test build pretends): the page then says where the books are sold. */
const canBuy = purchases.available || PLUS_TEST
const running = computed(() => purchases.status.value === 'purchasing')
async function buy(b: LibraryBook) {
  if (running.value) return
  at.value = b.id
  await purchases.buyBook(b.id, true)
}
// however the book came (bought now, approved by the other parent a moment later): it stands in front on the shelf, a coloring book also in the painting program
watch(
  () => books.value.filter((b) => b.own === 'owned').map((b) => b.id),
  (now, before) => {
    if (!open.value) return
    for (const id of now.filter((x) => !(before ?? []).includes(x))) {
      noteBookUsed(id)
      if (bookOf(id)?.kind !== 'coloring') continue
      shelf.add(id)
      void fetchForTheRoad(id)
    }
  }
)
const message = computed(() => {
  const s = purchases.status.value
  if (s === 'done') return ''
  if (s === 'pending') return t('app.read.digitalPending')
  if (s === 'failed') return t('app.read.digitalFailed')
  if (s === 'unavailable') return t('app.read.digitalUnavailable')
  return ''
})
/** Nothing was bought since the page was opened (`at`): what the store says belongs to "restore purchases". */
const restoreMessage = computed(() => (!at.value && ['restored', 'nothing', 'failed', 'unavailable'].includes(purchases.status.value) ? t(`app.buy.status_${purchases.status.value}`) : ''))
function restore() {
  at.value = ''
  void purchases.restoreAll()
}

/**
 * The book takes the place of this page: the child who closes it later must not land on the prices (or at the parental gate), nor in the overview for parents, nor in the
 * look inside of the same book, which looks like the book itself.
 */
function openBook(b: LibraryBook) {
  noteBookUsed(b.id)
  const [before, query] = (previousPath() ?? '').split('?')
  const isBefore = (name: string, params = {}) => before === router.resolve({ name, params }).path
  const painting = isBefore('app-coloring') && new URLSearchParams(query).get('book') === b.id
  // opened from the very same coloring book or its picture (locked a moment ago): one step back, and it is open
  if (painting || (b.kind === 'coloring' && isBefore('app-coloring-book', { bookId: b.id }))) return router.back()
  if (isBefore('app-book-preview', { bookId: b.id })) return stepBackThen(router, () => void router.replace(openRoute(b)))
  if (isBefore('app-parents')) return stepBackThen(router, () => void router.replace({ name: 'app-my-books' }).then(() => router.push(openRoute(b))))
  void router.replace(openRoute(b))
}
const toPrinted = (b?: LibraryBook) => void openExternal(b?.printedUrl || STORE_BOOKS_URL, true)
</script>

<template lang="pug">
  div(class="buy-page")
    template(v-if="open")
      LkPageHead(:title="t('app.library.buyTitle')" :subtitle="t('app.library.buySub')" :lamb="false" @back="back")
      main(class="buy-body")
        p(v-if="!canBuy" class="buy-note lk-panel") {{ t('app.buy.bookInApp') }}

        //- the book the parents come from
        section(v-if="asked" class="buy-first lk-panel" :data-book-id="asked.id" data-test="buy-asked")
          img(:src="asked.cover" :alt="asked.title" draggable="false" :style="{ aspectRatio: String(asked.ratio) }" @error="onImgFallback")
          div(class="buy-info")
            h2(class="buy-name") {{ asked.title }}
            p(class="buy-kind") {{ kindLine(asked) }}
            p(v-if="asked.digital" class="buy-what") {{ whatLine(asked) }}
            template(v-if="isMine(asked)")
              p(class="buy-done" role="status") {{ asked.own === 'free' ? t('app.library.isFree') : t('app.library.bought') }}
              div(class="buy-row")
                button(type="button" class="lk-btn" data-test="buy-open" @click="openBook(asked)") {{ t('app.library.openNow') }}
                button(v-if="asked.kind === 'picture'" type="button" class="lk-btn lk-btn--outline" data-test="buy-pdf" :disabled="!!pdf.busy.value" @click="pdf.save(asked.id, lang)") {{ t('app.read.digitalDownload') }}
              button(v-if="PLUS_TEST && asked.own === 'owned'" type="button" class="buy-link" data-test="buy-undo" @click="setTestBook(asked.id, false)") {{ t('app.read.digitalTestUndo') }}
            button(v-else-if="asked.digital && canBuy" type="button" class="lk-btn lk-btn--full" data-test="buy-first" :disabled="running" @click="buy(asked)") {{ t('app.library.buyPrice', { price: priceOf(asked) }) }}
            p(v-if="message && at === asked.id && !isMine(asked)" class="buy-message" role="status") {{ message }}
            button(v-if="asked.printedUrl" type="button" class="buy-link" data-test="buy-printed" @click="toPrinted(asked)") {{ t('app.library.printedThis') }}

        section(v-if="toBuy.length" class="buy-part")
          h2(class="buy-title") {{ t(asked ? 'app.library.more' : 'app.library.allBooks') }}
          ul(class="buy-list")
            li(v-for="b in toBuy" :key="b.id" class="buy-item lk-panel" :data-book-id="b.id")
              img(:src="b.cover" alt="" loading="lazy" draggable="false" :style="{ aspectRatio: String(b.ratio) }" @error="onImgFallback")
              div(class="buy-info")
                h3(class="buy-item-name") {{ b.title }}
                p(class="buy-kind") {{ kindLine(b) }}
                p(v-if="isMine(b)" class="buy-done" role="status") {{ t('app.library.bought') }}
                p(v-else class="buy-price") {{ priceOf(b) }}
                p(v-if="message && at === b.id && !isMine(b)" class="buy-message" role="status") {{ message }}
              button(v-if="isMine(b)" type="button" class="lk-btn lk-btn--small" @click="openBook(b)") {{ t('app.library.open') }}
              button(v-else-if="canBuy" type="button" class="lk-btn lk-btn--outline lk-btn--small" :aria-label="t('app.library.buy') + ': ' + b.title" :disabled="running" @click="buy(b)") {{ t('app.library.buy') }}

        section(v-if="owned.length" class="buy-part")
          h2(class="buy-title") {{ t('app.library.yours') }}
          ul(class="buy-list")
            li(v-for="b in owned" :key="b.id" class="buy-item lk-panel" :data-book-id="b.id")
              img(:src="b.cover" alt="" loading="lazy" draggable="false" :style="{ aspectRatio: String(b.ratio) }" @error="onImgFallback")
              div(class="buy-info")
                h3(class="buy-item-name") {{ b.title }}
                button(v-if="b.kind === 'picture'" type="button" class="buy-link" :disabled="!!pdf.busy.value" @click="pdf.save(b.id, lang)") {{ t('app.read.digitalDownload') }}
                button(v-if="PLUS_TEST" type="button" class="buy-link" @click="setTestBook(b.id, false)") {{ t('app.read.digitalTestUndo') }}
              button(type="button" class="lk-btn lk-btn--outline lk-btn--small" @click="openBook(b)") {{ t('app.library.open') }}

        div(class="buy-end")
          button(type="button" class="buy-link" data-test="buy-all-printed" @click="toPrinted()") {{ t('app.library.printed') }}
          button(v-if="purchases.available" type="button" class="buy-link" data-test="buy-restore" :disabled="running" @click="restore") {{ t('app.buy.restore') }}
          p(v-if="restoreMessage" class="buy-message" role="status") {{ restoreMessage }}
</template>

<style scoped lang="sass">
button
  -webkit-tap-highlight-color: transparent

.buy-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(2.5rem + env(safe-area-inset-bottom, 0px))

.buy-body
  max-width: 720px
  margin: 0 auto
  padding: 8px 16px 0

.buy-note
  margin: 0 0 16px
  padding: 14px 16px

.buy-first
  display: flex
  gap: 16px
  align-items: flex-start
  padding: 16px

  > img
    flex: none
    width: 34%
    max-width: 180px
    height: auto
    object-fit: cover
    border-radius: 12px
    box-shadow: var(--lk-shadow)

.buy-info
  flex: 1
  min-width: 0

.buy-name,
.buy-item-name
  overflow-wrap: anywhere
  -webkit-hyphens: auto
  hyphens: auto

.buy-name
  margin: 0
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.2

.buy-kind
  margin: 3px 0 0
  color: var(--lk-muted)
  font-size: 0.95rem

.buy-what
  margin: 8px 0 12px
  font-size: 1rem
  line-height: 1.4

.buy-row
  display: flex
  flex-wrap: wrap
  gap: 10px

.buy-done
  margin: 8px 0 10px
  color: var(--lk-ok)
  font-weight: 700

.buy-message
  margin: 10px 0 0
  font-weight: 700

.buy-part
  margin-top: 24px

.buy-title
  margin: 0 0 10px
  font-size: 1.2rem
  font-weight: 800

.buy-list
  list-style: none
  margin: 0
  padding: 0
  display: flex
  flex-direction: column
  gap: 10px

.buy-item
  display: flex
  align-items: center
  gap: 14px
  padding: 10px 14px

  > img
    flex: none
    width: 52px
    height: auto
    object-fit: cover
    border-radius: 6px

  > .lk-btn
    flex: none

// a narrow phone: the button stands under the name, so that long names have room
@media (max-width: 399px)
  .buy-item
    flex-wrap: wrap

    > .buy-info
      flex: 1 1 calc(100% - 66px)

    > .lk-btn
      flex: 1 1 100%

.buy-item-name
  margin: 0
  font-size: 1.05rem
  font-weight: 800
  line-height: 1.2

.buy-price
  margin: 2px 0 0
  font-weight: 700

.buy-end
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 2px
  margin-top: 22px

.buy-link
  display: block
  min-height: 44px
  padding: 0
  border: none
  background: transparent
  color: var(--lk-accent)
  font: inherit
  font-weight: 700
  text-align: left
  text-decoration: underline
  text-underline-offset: 3px
  cursor: pointer
</style>
