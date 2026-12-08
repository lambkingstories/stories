/**
 * The pictures that can be made into a puzzle (Anton 8.12.2026): what the child has painted, the pages of the books and the cards it has won
 * (front and back). Of the books it is the pictures of the pages, not the covers: under "books" every book shows the pages that are free for this
 * child (the look inside of a picture book, the pages of a coloring book it may use); the picture books that were bought stand apart ("mine") with
 * all their pages, and only when there is one. Nothing new is painted for it and nothing leaves the device.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import useApiBooks from '@/use/useApiBooks'
import { allowedPages } from '@/use/useBookAccess'
import { ownsBook } from '@/use/usePremium'
import { storeBookEdition, storeBookIn, storeBooks } from '@/data/storeBooks'
import useContentLanguage, { bookIn } from '@/use/useContentLanguage'
import useRewardCounts from '@/use/useRewardCounts'
import { listArtworks, type ArtworkMeta } from '@/use/useArtworks'
import { isArtworkLocked } from '@/use/artworkAccess'
import { pickLocalizedImage, type ApiBook } from '@/types/apiBook'
import { coloringPagesOfBook, isColoringBook } from '@/utils/coloringBook'
import { prependBaseUrl } from '@/utils/function'
import type { PuzzleSource } from '@/data/puzzleWords'

export interface PuzzlePicture {
  id: string
  source: PuzzleSource
  title: string
  /** The address of the picture (a data address for a painting). */
  src: string
}

/** A book and the pages of it that can be puzzled. */
export interface PuzzleBook {
  id: string
  title: string
  cover: string
  pages: PuzzlePicture[]
  /** The id of a bought book whose pages may have to be fetched first (Android), else empty. */
  pack: string
}

/** The name of a coloring book without its series and number ("Mit Buntstift …: Noah (Band 2)" → "Noah"): under a small picture only that has room. */
export const shortBookTitle = (title: string): string =>
  title
    .replace(/^[^:]+:\s*/, '')
    .replace(/^(Band|Book|Volume)\s*\d+\s*[-–:]\s*/i, '')
    .replace(/\s*\((Band|Book|Volume)\s*\d+\)\s*$/i, '')
    .trim() || title

export default function usePuzzlePictures() {
  const { locale } = useI18n({ useScope: 'global' })
  const apiBooks = useApiBooks()
  const { shelfLanguage } = useContentLanguage()
  const { albums } = useRewardCounts()

  const artworks = ref<ArtworkMeta[]>([])
  const ready = ref(false)
  async function load() {
    void apiBooks.loadAllBooks().catch(() => undefined)
    try {
      artworks.value = await listArtworks()
    } catch {
      artworks.value = []
    }
    ready.value = true
  }

  const painted = computed<PuzzlePicture[]>(() =>
    artworks.value
      // (a painting on a page that needs Plus again is only looked at, not played with)
      .filter((a) => !!a.thumb && !isArtworkLocked(a))
      .map((a) => ({ id: `painted:${a.id}`, source: 'painted' as const, title: a.title, src: a.thumb }))
  )

  const lang = computed<'de' | 'en'>(() => (String(locale.value).startsWith('de') ? 'de' : 'en'))

  /** The coloring books: the pages this child may use (one free page, the whole book when it is free or unlocked). */
  const coloring = computed<PuzzleBook[]>(() => {
    // (without a network and without a kept list there are no books: the list is empty then, not missing)
    const all = (apiBooks.state.all ?? []) as readonly ApiBook[]
    if (!all.length) return []
    const l = shelfLanguage(all)
    const out: PuzzleBook[] = []
    for (const b of all) {
      if (!isColoringBook(b) || !bookIn(b, l)) continue
      const loc = l === 'en' ? b.localizations.en : b.localizations.de
      if (!loc) continue
      const pages = coloringPagesOfBook(b, l)
      const free = pages.slice(0, allowedPages(b.bookId, 'coloring', pages.length, b.freePages))
      if (!free.length) continue
      out.push({
        id: `book:${b.bookId}`,
        title: shortBookTitle(loc.title),
        cover: pickLocalizedImage(b.previewImage, l) || pickLocalizedImage(b.coverImage, l) || free[0]!.url,
        pages: free.map((p) => ({ id: `book:${b.bookId}:${p.n}`, source: 'books' as const, title: p.title || loc.title, src: p.url })),
        pack: ''
      })
    }
    return out
  })

  /** The picture books of the store in this language. */
  const store = computed(() => storeBooks.filter((b) => storeBookIn(b, lang.value)).map((b) => ({ b, ed: storeBookEdition(b, lang.value) })))

  const books = computed<PuzzleBook[]>(() => [
    // the look inside of a picture book is free for everybody
    ...store.value
      .filter(({ ed }) => ed.preview.length > 0)
      .map(({ b, ed }) => ({
        id: `store:${b.id}`,
        title: ed.title,
        cover: prependBaseUrl(ed.cover),
        pages: ed.preview.map((p, i) => ({ id: `store:${b.id}:${i}`, source: 'books' as const, title: ed.title, src: prependBaseUrl(p.src) })),
        pack: ''
      })),
    ...coloring.value
  ])

  /** The picture books that were bought: all their pages. */
  const mine = computed<PuzzleBook[]>(() =>
    store.value
      .filter(({ b, ed }) => !!ed.digital && ownsBook(b.id))
      .map(({ b, ed }) => ({
        id: `mine:${b.id}`,
        title: ed.title,
        cover: prependBaseUrl(ed.cover),
        pages: ed.digital!.pages.map((p, i) => ({ id: `mine:${b.id}:${i}`, source: 'mine' as const, title: ed.title, src: prependBaseUrl(p.src) })),
        pack: b.id
      }))
  )

  const cards = computed<PuzzlePicture[]>(() => {
    void locale.value
    const out: PuzzlePicture[] = []
    for (const a of albums.value) {
      if (!a.set.have || !a.art) continue
      out.push({ id: `card:${a.journey.id}:front`, source: 'cards', title: a.journey.title, src: prependBaseUrl(a.art.front) })
      out.push({ id: `card:${a.journey.id}:back`, source: 'cards', title: a.journey.title, src: prependBaseUrl(a.art.back) })
    }
    return out
  })

  /** The pictures that are chosen straight away (painted, cards); the books are chosen first, then one of their pages. */
  const bySource = computed<Record<'painted' | 'cards', PuzzlePicture[]>>(() => ({ painted: painted.value, cards: cards.value }))
  const booksOf = computed<Record<'books' | 'mine', PuzzleBook[]>>(() => ({ books: books.value, mine: mine.value }))
  return { load, ready, bySource, booksOf }
}
