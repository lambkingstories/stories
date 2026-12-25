<script setup lang="ts">
/**
 * "Lesen → Books → Vorschau" and "Jetzt lesen": both are read the same way, full screen with pages that turn (`BookFlip`; Anton 27.11.2026).
 * The look inside has the cover, the sample pages and a closing page: a book that is for sale as a digital book (`digital` in `storeBooks`)
 * offers "Digital kaufen" there (one purchase of the store, not part of Plus) and the printed book (a button to the store, which leaves the
 * app through `openExternal`, which asks the parents first); who owns it finds "Jetzt lesen" and "Als PDF speichern" instead. A book that
 * is not in the store yet ("coming soon") only says that it comes soon. The route "lesen" shows all pages of a bought book.
 */
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BookFlip from '@/components/molecules/BookFlip.vue'
import type { BookFlipEnd, BookFlipPage } from '@/components/atoms/BookFlipPage.vue'
import ZIconography from '@/components/atoms/ZIconography.vue'
import { storeBookEdition, storeBooks } from '@/data/storeBooks'
import useContentLanguage from '@/use/useContentLanguage'
import { bookProductId } from '@/data/plusProducts'
import usePremium, { PLUS_TEST } from '@/use/usePremium'
import usePurchases, { shownPrice } from '@/use/usePurchases'
import { requireParent } from '@/use/useParentalGate'
import { goBackTo } from '@/utils/navBack'
import { openExternal } from '@/utils/openExternal'
import { deliverFile, loadFile } from '@/utils/deliverFile'
import { prependBaseUrl } from '@/utils/function'
import { bookNeedsPack, ensureBookPack } from '@/utils/mediaSplit'
import { pictureVoice, type BookVoice } from '@/utils/bookVoice'

const { t } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()

const book = computed(() => storeBooks.find((b) => b.id === String(route.params.bookId)) ?? null)

// the edition of the language of the app (the same language the shelf of the books uses); one purchase of the store opens both
const { shelfLanguage } = useContentLanguage()
const edition = computed(() => (book.value ? storeBookEdition(book.value, shelfLanguage([{ localizations: { de: 1, en: 1 } }])) : null))

const { ownsBook, setTestBook } = usePremium()
const purchases = usePurchases()
/** The person has bought this book as a digital book. */
const owned = computed(() => !!book.value?.digital && ownsBook(book.value.id))
/** The whole book is read (the route "lesen", and the book is owned); anything else is the look inside. */
const fullBook = computed(() => route.name === 'app-book-read' && owned.value)
const price = computed(() => (book.value?.digital ? shownPrice(bookProductId(book.value.id), book.value.digital.price, t('app.plus.priceLoading')) : ''))

function goBack() {
  goBackTo(router, { name: 'app-books' })
}

/**
 * Android: the pages of a bought book lie in the Play pack of the book. The reader waits for it (a loading screen says so); without it the pages would stay empty.
 */
const pagesHere = ref(false)
const waitsForPack = computed(() => fullBook.value && !!book.value && bookNeedsPack(book.value.id) && !pagesHere.value)
watch(
  () => (fullBook.value ? book.value?.id : undefined),
  async (id) => {
    pagesHere.value = false
    if (!id || !bookNeedsPack(id)) return
    if (await ensureBookPack(id)) pagesHere.value = true
    else goBack()
  },
  { immediate: true }
)

function toStore() {
  if (book.value) void openExternal(book.value.url)
}

/** The digital book is bought through the store of the phone (the parental gate comes first); the test build only pretends. */
function buyDigital() {
  if (book.value) void purchases.buyBook(book.value.id)
}

/** The whole book, page by page. */
function toRead() {
  if (book.value) void router.push({ name: 'app-book-read', params: { bookId: book.value.id } })
}

/**
 * The whole book as a file. The PDF is read as soon as the book is owned, so that the share sheet can open right after the tap
 * (WebKit only opens it shortly after a touch).
 */
const pdfFile = shallowRef<File | null>(null)
/** What the end page says after "Save as PDF" (empty while the system's own sheet says enough). */
const saveNote = ref<'' | 'digitalSaved' | 'digitalSaveFailed'>('')
let pdfAsked = false
async function readPdf(): Promise<File | null> {
  const b = book.value
  if (!b?.digital || !edition.value?.digital) return null
  // read ahead only what is on the phone already (the tap on "Save" fetches the pack of the book first)
  if (bookNeedsPack(b.id) && !pdfAsked) return null
  try {
    pdfFile.value ??= await loadFile(prependBaseUrl(edition.value!.digital!.pdf), `${edition.value!.title}.pdf`, 'application/pdf')
  } catch (error) {
    console.warn('[book] the PDF could not be read', error)
  }
  return pdfFile.value
}
watch(owned, (yes) => { if (yes) void readPdf() }, { immediate: true })
// the language changed: the file of the other edition has to be read again
watch(() => edition.value?.digital?.pdf, () => { pdfFile.value = null; if (owned.value) void readPdf() })

/** The file leaves the app, so the parental gate comes first. */
let saving = false
async function download() {
  if (saving) return
  saving = true
  try {
    await saveBook()
  } finally {
    saving = false
  }
}
async function saveBook() {
  saveNote.value = ''
  if (!(await requireParent())) return
  const id = book.value?.id
  if (id && bookNeedsPack(id)) {
    if (!(await ensureBookPack(id))) return
    pdfAsked = true
  }
  const file = pdfFile.value ?? (await readPdf())
  const result = file ? await deliverFile(file) : 'failed'
  // (`tap`: the iPhone wants a fresh tap; the file is here now, and the note says to tap once more)
  if (result === 'failed' || result === 'tap') saveNote.value = 'digitalSaveFailed'
  else if (result === 'saved') saveNote.value = 'digitalSaved'
}

/** Bought before (a new phone, the app installed again): the store says so and the book is open. */
async function restore() {
  if (await requireParent()) await purchases.restoreAll()
}

/** Said under the buy button when the purchase did not go through, or what bringing purchases back found. */
const buyMessage = computed(() => {
  const s = purchases.status.value
  if (s === 'restored' || s === 'nothing') return t(`app.buy.status_${s}`)
  if (s === 'pending') return t('app.read.digitalPending')
  if (s === 'failed') return t('app.read.digitalFailed')
  if (s === 'unavailable') return t('app.read.digitalUnavailable')
  return ''
})

/** The closing page of the look inside. */
const endPage = computed<BookFlipEnd>(() => {
  const b = book.value!
  const ed = edition.value!
  const cover = prependBaseUrl(ed.cover)
  if (b.comingSoon) return { cover, badge: t('app.read.comingSoon'), title: t('app.read.previewSoonTitle'), text: t('app.read.previewSoonText'), buttons: [] }
  if (owned.value) {
    const buttons: BookFlipEnd['buttons'] = [
      { label: t('app.read.digitalRead'), kind: 'primary', testid: 'bp-read', action: toRead },
      { label: t('app.read.digitalDownload'), kind: 'outline', testid: 'bp-download', action: download }
    ]
    if (PLUS_TEST) buttons.push({ label: t('app.read.digitalTestUndo'), kind: 'link', testid: 'bp-test-undo', action: () => setTestBook(b.id, false) })
    return { cover, title: t('app.read.digitalOwned'), text: t('app.read.digitalOwnedText'), note: saveNote.value ? t(`app.read.${saveNote.value}`) : undefined, buttons }
  }
  const store = (label: string, kind: 'primary' | 'outline') => ({ label, kind, testid: 'bp-store', action: toStore })
  if (b.digital) {
    return {
      cover,
      title: t('app.read.previewBuyTitle'),
      text: t(ed.printed ? 'app.read.digitalBuyText' : 'app.read.digitalOnlyText'),
      note: buyMessage.value || t('app.read.digitalNote'),
      buttons: [
        { label: t('app.read.digitalBuy', { price: price.value }), kind: 'primary', testid: 'bp-digital', disabled: purchases.status.value === 'purchasing', action: buyDigital },
        ...(ed.printed ? [store(t('app.read.printedBook'), 'outline')] : []),
        ...(purchases.available ? [{ label: t('app.buy.restore'), kind: 'link' as const, testid: 'bp-restore', disabled: purchases.status.value === 'purchasing', action: restore }] : [])
      ]
    }
  }
  return { cover, title: t('app.read.previewBuyTitle'), text: t('app.read.previewBuyText'), note: t('app.read.storeParents'), buttons: [store(t('app.read.storeButton'), 'primary')] }
})

/** The whole book, or the cover, the sample pages and the closing page. */
const pages = computed<BookFlipPage[]>(() => {
  const b = book.value
  if (!b) return []
  const ed = edition.value!
  if (fullBook.value) return (ed.digital ?? b.digital!).pages.map((p) => prependBaseUrl(p.src))
  return [prependBaseUrl(ed.cover), ...ed.preview.map((p) => prependBaseUrl(p.src)), { end: endPage.value }]
})

/** A bought book can be read aloud (the recordings of the language of its pages). */
const voices = computed<(BookVoice | null)[] | undefined>(() => {
  const b = book.value
  if (!b || !fullBook.value) return undefined
  return (edition.value?.digital ?? b.digital!).pages.map((p) => {
    const n = /seite-(\d+)\./.exec(p.src)?.[1]
    const src = n ? pictureVoice(b.id, p.src.includes('/en/') ? 'en' : 'de', Number(n)) : null
    return src ? { src } : null
  })
})

onMounted(() => {
  purchases.resetPurchaseStatus()
  if (book.value?.digital) void purchases.loadBookPrice(book.value.id)
})
</script>

<template lang="pug">
  div(class="bp-page")
    //- a full-screen reader on top of everything (the page below stays empty); the look inside and the whole book each start at the cover
    Teleport(v-if="book" to="body")
      BookFlip(v-if="!waitsForPack" :key="fullBook ? 'lesen' : 'vorschau'" :pages="pages" :voices="voices" :ratio="edition?.ratio ?? 1" :back-cover="fullBook" @close="goBack")
    template(v-else)
      button(type="button" class="bp-back lk-btn lk-btn--outline lk-btn--small" @click="goBack")
        ZIconography(name="chevron-left" :size="20")
        span {{ t('app.read.back') }}
      p(class="bp-empty") {{ t('app.read.booksEmpty') }}
</template>

<style scoped lang="sass">
.bp-page
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)

.bp-back
  margin: 16px
  gap: 4px
  padding: 0 18px 0 10px

.bp-empty
  text-align: center
  color: var(--lk-muted)
  margin: 32px 0
</style>
