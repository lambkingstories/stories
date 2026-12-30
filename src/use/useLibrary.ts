/**
 * "Lambys Bibliothek" (Anton 29.12.2026): the picture books and the coloring books in one list, wherever they come from (`storeBooks`, the server). What the family
 * has (bought, or free) stands in "Meine Bücher", a place of its own next to the library; everything else is in the library, to be discovered. The child sees no price and no buy button: prices and buying are on the
 * page for parents (`AppBuyBooksView`, behind the parental gate). The stories are not part of it, they have their own place in "Lesen".
 */
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeBookEdition, storeBookIn, storeBooks } from '@/data/storeBooks'
import { printedBookUrl } from '@/data/bookPages'
import useApiBooks from '@/use/useApiBooks'
import useContentLanguage, { bookIn } from '@/use/useContentLanguage'
import { listArtworks, pageArtworkId, type ArtworkMeta } from '@/use/useArtworks'
import { cacheUrlToBlobUrl } from '@/use/useBookCache'
import { freePicturesOf, isBookLocked } from '@/use/useBookAccess'
import { PLUS_UI, PREMIUM_TEASER, hasBook, hasFeature, ownsBook } from '@/use/usePremium'
import { pickLocalizedImage, type ApiBook } from '@/types/apiBook'
import { ownershipOf, type Ownership } from '@/utils/bookOwnership'
import { hasBookVoice } from '@/utils/bookVoice'
import { coloringPagesOfBook } from '@/utils/coloringBook'
import { coloringAgeGroup, splitColoringTitle, type ColoringAgeGroup } from '@/utils/coloringTitles'
import { contentLocale } from '@/utils/contentLocale'
import { prependBaseUrl } from '@/utils/function'
import { withPlaceholder } from '@/utils/placeholder'
import { booksOfArea } from '@/utils/readingAreas'
import { sizedImage } from '@/utils/sizedImage'

export type LibraryKind = 'picture' | 'coloring'
export type LibraryFilter = 'all' | LibraryKind

export interface LibraryBook {
  id: string
  kind: LibraryKind
  /** The name of the book itself (without series and volume). */
  title: string
  text: string
  cover: string
  /** Width divided by height of the cover. */
  ratio: number
  own: Ownership
  /** Pages of a picture book, pictures of a coloring book (0: not known yet). */
  total: number
  /** Pictures that are painted already. */
  done: number
  age?: ColoringAgeGroup
  /** It is read aloud. */
  voice: boolean
  /** There is something to look at before it is bought. */
  inside: boolean
  /** Pictures of a coloring book that may be painted before it is bought (0: a picture book). */
  trial: number
  /** It is sold in the app (else there is only the printed book). */
  digital: boolean
  /** The page of the printed book; empty when there is none in this language. */
  printedUrl: string
}

export const isMine = (b: Pick<LibraryBook, 'own'>): boolean => b.own !== 'locked'

// ── what was used last stands in front ───────────────────────────────────────────────────

const USED_KEY = 'lk-library-used-v1'
function readUsed(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(USED_KEY) ?? '{}') as unknown
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, t]) => typeof t === 'number')) : {}
  } catch {
    return {}
  }
}
const used = ref<Record<string, number>>(readUsed())
/** The book was opened (or has just been bought): it stands in front on the shelf. */
export function noteBookUsed(id: string, now = Date.now()) {
  used.value = { ...used.value, [id]: now }
  try {
    localStorage.setItem(USED_KEY, JSON.stringify(used.value))
  } catch {
    // no storage: the order only lasts until the app is closed
  }
}

/** Mine: what was used last in front, then in the order of the shelf. */
export function sortMine(books: readonly LibraryBook[], lastUsed: Readonly<Record<string, number>>): LibraryBook[] {
  return books.map((b, i) => ({ b, i })).sort((x, y) => (lastUsed[y.b.id] ?? 0) - (lastUsed[x.b.id] ?? 0) || x.i - y.i).map((x) => x.b)
}

/** The way to a book that is mine: straight to reading or painting. */
export const openRoute = (b: Pick<LibraryBook, 'id' | 'kind'>) =>
  b.kind === 'picture' ? { name: 'app-book-read', params: { bookId: b.id } } : { name: 'app-coloring-book', params: { bookId: b.id }, query: { from: 'read' } }

export default function useLibrary() {
  const { locale } = useI18n({ useScope: 'global' })
  const api = useApiBooks()
  const { shelfLanguage } = useContentLanguage()

  const works = ref<ArtworkMeta[]>([])
  onMounted(() => {
    void api.loadAllBooks()
    listArtworks()
      .then((l) => (works.value = l))
      .catch(() => (works.value = []))
  })

  const all = computed<ApiBook[]>(() => (api.state.all ?? []) as ApiBook[])
  const coloring = computed(() => booksOfArea(all.value, 'coloring'))
  const single = computed(() => booksOfArea(all.value, 'books'))
  /** For the round flags: the languages the shelf has (our own picture books exist in both). */
  const flagBooks = computed(() => [{ localizations: { de: 1, en: 1 } }, ...coloring.value])
  const lang = computed(() => shelfLanguage(flagBooks.value))

  const pictureBooks = computed<LibraryBook[]>(() => {
    // in English only the books that exist in English, with their English cover (Anton 22.11.2026)
    const own = storeBooks
      .filter((b) => !b.comingSoon && storeBookIn(b, lang.value))
      .map((b): LibraryBook => {
        const ed = storeBookEdition(b, lang.value)
        return {
          id: b.id,
          kind: 'picture',
          title: ed.title,
          text: b.text[lang.value],
          cover: prependBaseUrl(ed.cover),
          ratio: ed.ratio,
          own: ownershipOf({ free: false, owned: !!ed.digital && ownsBook(b.id), plus: false }),
          total: ed.digital?.pages.length ?? 0,
          done: 0,
          voice: hasBookVoice(b.id),
          inside: ed.preview.length > 0,
          trial: 0,
          digital: !!ed.digital,
          printedUrl: ed.printed ? b.url : ''
        }
      })
    // single printed books of the server: only a pointer for the parents
    const printed = single.value
      .filter((b) => bookIn(b, lang.value))
      .map((b): LibraryBook => {
        const loc = b.localizations?.[lang.value] ?? b.localizations?.de
        return {
          id: b.bookId,
          kind: 'picture',
          title: loc?.title ?? '',
          text: loc?.shortDescription ?? '',
          cover: withPlaceholder(sizedImage(pickLocalizedImage(b.previewImage, lang.value), 280)),
          ratio: 1,
          own: 'locked',
          total: 0,
          done: 0,
          voice: false,
          inside: false,
          trial: 0,
          digital: false,
          printedUrl: printedBookUrl(b.bookId, pickLocalizedImage(b.etsyLink, lang.value), lang.value)
        }
      })
    return [...own, ...printed]
  })

  /** All coloring books; `here`: it belongs on the shelf of the chosen language. */
  const everyColoring = computed<{ book: LibraryBook; here: boolean }[]>(() => {
    const painted = new Set(works.value.map((w) => w.id))
    return coloring.value
      .map((b) => {
        const loc = b.localizations?.[lang.value] ?? b.localizations?.de
        const title = loc?.title || b.bookId
        const pages = coloringPagesOfBook(b, locale.value)
        const free = !PREMIUM_TEASER || (pages.length > 0 && !hasBook(b.bookId) && !isBookLocked(b.bookId, 'coloring', pages.length, b.freePages))
        const book: LibraryBook = {
          id: b.bookId,
          kind: 'coloring',
          title: splitColoringTitle(title).name,
          text: loc?.shortDescription ?? '',
          cover: withPlaceholder(sizedImage(pickLocalizedImage(b.previewImage, lang.value), 280)),
          ratio: 0.75,
          own: ownershipOf({ free, owned: ownsBook(b.bookId) || (!PLUS_UI && hasBook(b.bookId)), plus: PLUS_UI && hasFeature('allBooks') }),
          total: pages.length,
          done: pages.filter((p) => painted.has(pageArtworkId(p.url, 1))).length,
          age: coloringAgeGroup(b, title),
          voice: hasBookVoice(b.bookId),
          inside: true,
          trial: freePicturesOf(b.bookId, b.freePages),
          digital: true,
          printedUrl: printedBookUrl(b.bookId, b.etsyLink?.[contentLocale(locale.value)] ?? '', contentLocale(locale.value))
        }
        // what was bought never disappears, also when the book does not exist in the language of the shelf
        return { book, here: bookIn(b, lang.value) || book.own === 'owned', released: Date.parse(b.releaseDate) || 0 }
      })
      .sort((a, b) => (a.book.age ?? '').localeCompare(b.book.age ?? '') || a.released - b.released || a.book.id.localeCompare(b.book.id))
  })

  const books = computed<LibraryBook[]>(() => [...pictureBooks.value, ...everyColoring.value.filter((x) => x.here).map((x) => x.book)])
  const mine = computed(() => sortMine(books.value.filter(isMine), used.value))
  const fresh = computed(() => books.value.filter((b) => !isMine(b)))
  /** Any book, also one that is not on the shelf of this language (a German coloring book on the paint shelf leads here, too). */
  const bookOf = (id: string) => pictureBooks.value.find((b) => b.id === id) ?? everyColoring.value.find((x) => x.book.id === id)?.book
  const ready = computed(() => api.state.listReady || !!api.state.all)
  /** The list of the server could not be loaded and none is kept on the device. */
  const failed = computed(() => ready.value && !!api.state.listFailed && !coloring.value.length)

  /** A coloring book that was bought: all its pictures come onto the device, so that it can be painted on the way too. Never throws. */
  async function fetchForTheRoad(id: string): Promise<void> {
    try {
      const book = (await api.loadBook(id)) as ApiBook | undefined
      if (!book) return
      for (const p of coloringPagesOfBook(book, locale.value)) {
        const url = await cacheUrlToBlobUrl(p.url, id)
        if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      }
    } catch {
      // the pages come when they are opened
    }
  }

  return { books, mine, fresh, bookOf, lang, flagBooks, ready, failed, reload: () => api.loadAllBooks(), loadBook: api.loadBook, fetchForTheRoad }
}
