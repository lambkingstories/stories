/**
 * Reactive store of books fetched from the Render API, layered on top of the
 * IndexedDB cache (`useBookCache`). Cache-first: always returns the cached
 * copy if present, then kicks off a network check in the background to
 * refresh the cache when `updatedDate` advances. This is the single source of
 * truth for book content app-side; `useModels` only retains watch-list /
 * last-read / playback state and the (static) series catalogue.
 */
import { reactive, readonly } from 'vue'
import { booksApi } from '@/api/booksApi'
import useBookCache from '@/use/useBookCache'
import useOfflineStories from '@/use/useOfflineStories'
import type { ApiBook } from '@/types/apiBook'
import { localColoringBooks, localColoringBooksMissingFrom } from '@/data/localColoringBooks'
import { isHiddenBook, isHiddenBookOrSeries } from '@/data/hiddenBooks'
import { readBookList, writeBookList } from '@/utils/bookListCache'

const state = reactive<{
  byId: Record<string, ApiBook>
  all: ApiBook[] | null
  loading: Record<string, boolean>
  listLoading: boolean
  /**
   * The first attempt to get the list is over (the net answered, or failed, or the list kept on the device is there): from now on an
   * empty shelf means "nothing here" and not "still loading". Screens show placeholders until then.
   */
  listReady: boolean
  /** The last try to fetch the list of all books failed (no net, or the server does not answer): the stories kept on the device are shown. */
  listFailed: boolean
  error: string | null
}>({
  byId: {},
  all: null,
  loading: {},
  listLoading: false,
  listReady: false,
  listFailed: false,
  error: null
})

const cache = useBookCache()
// the stories kept for reading without a net (see `useOfflineStories`); fetched when needed, so that importing this file does nothing
const offline = () => useOfflineStories()

/** The pictures of a book are fetched into the cache; for a kept story its size is counted afterwards. Never throws. */
async function prefetchAndMeasure(book: ApiBook): Promise<void> {
  try {
    await cache.prefetchBlobs(book)
    await offline().refreshSize(book.bookId)
  } catch {
    // the pictures come with the next opening
  }
}

/** A book was opened: a story is kept from now on (text and pictures stay on the device for the road). */
async function keepOpened(book: ApiBook): Promise<void> {
  try {
    await offline().noteOpened(book)
  } catch {
    // nothing is kept, everything else works as before
  }
  await prefetchAndMeasure(book)
}

/** No list from the server: what lies on the device is put into the store, so that "continue reading" and "Gemerkt" still find their books. */
async function hydrateFromDevice(): Promise<void> {
  try {
    for (const { book } of await offline().list()) {
      const known = state.byId[book.bookId]
      if (!known || known.lean) state.byId[book.bookId] = book
    }
  } catch {
    // nothing kept
  }
}

async function refreshBookInBackground(bookId: string): Promise<void> {
  try {
    const fresh = await booksApi.getById(bookId)
    const cached = await cache.getCached(bookId)
    const cachedMs = cached ? Date.parse(cached.updatedDate) : 0
    const freshMs = Date.parse(fresh.updatedDate)
    // Always write the freshest book to the in-memory store so consumers
    // that key off `state.byId` (the BookDetail / Reader views) see new
    // server-side fields the moment the network returns — even when the
    // server didn't bump `updatedDate` (e.g. a schema migration that
    // re-shapes attachments without touching the document timestamp).
    state.byId[bookId] = fresh
    if (!cached || !Number.isFinite(cachedMs) || freshMs > cachedMs) {
      await cache.invalidateBookBlobs(bookId)
      await cache.saveBook(fresh)
    }
    void prefetchAndMeasure(fresh)
  } catch {
    // offline or server hiccup — cached copy stays authoritative
  }
}

/**
 * Books that ship inside the app: the test books of a test build (see `localColoringBooks`); they never touch the cache or the network.
 */
const localBookById = (id: string): ApiBook | undefined => localColoringBooks().find((b) => b.bookId === id)

/** A book that is hidden (itself or by its series) is not delivered, also not from the copy kept on the device. */
async function loadBook(bookId: string): Promise<ApiBook | null> {
  const book = await loadBookUnfiltered(bookId)
  if (book && isHiddenBookOrSeries(book)) {
    delete state.byId[bookId]
    return null
  }
  if (book && !book.lean && !localBookById(bookId)) void keepOpened(book)
  return book
}

async function loadBookUnfiltered(bookId: string): Promise<ApiBook | null> {
  if (isHiddenBook(bookId)) return null
  const local = localBookById(bookId)
  if (local) {
    state.byId[bookId] = local
    return local
  }
  if (state.loading[bookId]) return state.byId[bookId] ?? null
  state.loading[bookId] = true
  try {
    const stored = await cache.getCached(bookId)
    // a slim copy (no story text) is never used for reading
    const cached = stored && !stored.lean ? stored : null
    if (cached) {
      state.byId[bookId] = cached
      void refreshBookInBackground(bookId)
      return cached
    }
    const fresh = await booksApi.getById(bookId)
    await cache.saveBook(fresh)
    state.byId[bookId] = fresh
    return fresh
  } catch (err) {
    state.error = (err as Error).message
    return state.byId[bookId] ?? null
  } finally {
    state.loading[bookId] = false
  }
}

/** The books of a list that came from the device or from the net go into the store (a slim entry never replaces a whole book). */
function takeIntoStore(books: ApiBook[]): void {
  for (const b of books) {
    const known = state.byId[b.bookId]
    if (!(b.lean && known && !known.lean)) state.byId[b.bookId] = b
  }
}

/** Once per start, as soon as there is a list: paintings that have lost their book get it back (see `artworkBooks`). */
let paintingsSeen = false
async function lookAtPaintings(books: ApiBook[]): Promise<void> {
  if (paintingsSeen) return
  paintingsSeen = true
  try {
    await (await import('@/use/artworkBooks')).repairPaintings(books)
  } catch {
    // the next start tries again
  }
}

async function loadAllBooks(): Promise<ApiBook[]> {
  if (state.listLoading) return state.all ?? []
  state.listLoading = true
  // the books that ship with the app are there at once, while the backend is still answering (it may be asleep and slow)
  if (!state.all) {
    const own = localColoringBooks()
    if (own.length) state.all = own
  }
  // the list of the last visit is there at once, too (the net only refreshes it); it is read while the net is already asked
  const fromDevice = state.all?.length && state.all.some((b) => !localBookById(b.bookId)) ? null : readBookList()
  const net = booksApi.list()
  net.catch(() => undefined)
  if (fromDevice) {
    const kept = await Promise.race([fromDevice, net.then(() => null, () => null)])
    if (kept && !state.all?.some((b) => !localBookById(b.bookId))) {
      const books = [...kept.books.filter((b) => !isHiddenBookOrSeries(b)), ...localColoringBooksMissingFrom(kept.books)]
      state.all = books
      takeIntoStore(books)
      state.listReady = true
      void lookAtPaintings(books)
    }
  }
  try {
    void offline().init()
    const remote = (await net).filter((b) => !isHiddenBookOrSeries(b))
    const books = [...remote, ...localColoringBooksMissingFrom(remote)]
    state.all = books
    state.listFailed = false
    state.listReady = true
    state.error = null
    for (const b of books) {
      // a slim entry (no story text) never replaces a whole book that is already known, and is not kept for offline use:
      // the whole book is fetched and cached when it is opened
      const known = state.byId[b.bookId]
      if (!(b.lean && known && !known.lean)) state.byId[b.bookId] = b
      // a whole book from the list refreshes a copy that is kept already; it does not fill the device with every story of the server
      if (!b.lean && !localBookById(b.bookId) && offline().isStored(b.bookId)) void cache.saveBook(b)
    }
    void writeBookList(remote)
    void lookAtPaintings(books)
    return books
  } catch (err) {
    state.error = (err as Error).message
    state.listFailed = true
    state.listReady = true
    // offline: the books that ship with the app are still there (and the list of the last visit, when there is one), and the stories kept on the device
    if (!state.all) state.all = localColoringBooks()
    void hydrateFromDevice()
    return state.all ?? []
  } finally {
    state.listLoading = false
  }
}

// Volume number lives in the middle segment of the bookId — the
// AdminUI enforces a `<2-letter prefix>-<volume>-<short title>` shape
// (e.g. `fa-1-mission-friede`, `fa-10-mission-alle-fruechte`). Plain
// string sort puts "fa-10" right after "fa-1", so pull the number out
// and compare it numerically with a string-key fallback for ids that
// don't follow the pattern.
function volumeOf(id: string): number {
  const m = /^[a-z]+-(\d+)/i.exec(id)
  if (!m) return Number.POSITIVE_INFINITY
  const n = Number(m[1])
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY
}

function booksOfSeries(seriesId: string): ApiBook[] {
  const list = state.all ?? Object.values(state.byId)
  return list
    .filter((b) => b.bookSeriesId === seriesId)
    .sort((a, b) => {
      const va = volumeOf(a.bookId)
      const vb = volumeOf(b.bookId)
      if (va !== vb) return va - vb
      return a.bookId < b.bookId ? -1 : a.bookId > b.bookId ? 1 : 0
    })
}

function nextBookInSeries(book: ApiBook): ApiBook | null {
  const siblings = booksOfSeries(book.bookSeriesId)
  if (!siblings.length) return null
  const idx = siblings.findIndex((b) => b.bookId === book.bookId)
  if (idx < 0 || idx >= siblings.length - 1) return null
  return siblings[idx + 1] ?? null
}

export const useApiBooks = () => {
  return {
    state: readonly(state),
    loadBook,
    loadAllBooks,
    booksOfSeries,
    nextBookInSeries,
    getById: (id: string): ApiBook | null => {
      const book = state.byId[id] ?? null
      return book && isHiddenBookOrSeries(book) ? null : book
    }
  }
}

export default useApiBooks
