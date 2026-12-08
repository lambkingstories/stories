/**
 * Every picture of the app can be made into a puzzle (Anton 8.12.2026: "ich wähle ein Bild aus der App und das Programm macht ein Puzzle daraus").
 * Nothing is prepared for it: the program cuts the chosen picture at that moment (utils/jigsaw). Offered are: what the child has painted, the
 * pictures of the adventures, of the stories, of the pages of the books (never their covers; the bought picture books stand apart), the cards it has
 * won, and the further painted pictures of the app. Only what this child may see anyway: an adventure that needs Plus and a page that is not free
 * stay out, and so do the small pictures of the games (they would be blurred as a puzzle). Nothing leaves the device.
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
import useCatalogNames from '@/use/useCatalogNames'
import { journeys } from '@/data/adventures'
import { CARD_ART } from '@/data/cardArt'
import { BUILTIN_COLORING_PAGES } from '@/data/builtinColoringPages'
import { isJourneyPlusLocked } from '@/utils/adventureAccess'
import { inBibleOrder } from '@/utils/continueJourney'
import { PUZZLE_UI, type PuzzleSource } from '@/data/puzzleWords'
import { toLang } from '@/utils/lambiBrain'

export interface PuzzlePicture {
  id: string
  source: PuzzleSource
  title: string
  /** The address of the picture (a data address for a painting). */
  src: string
}

/** A book, an adventure or a series of stories, and its pictures. */
export interface PuzzleGroup {
  id: string
  title: string
  cover: string
  pages: PuzzlePicture[]
  /** What may have to be fetched before its pictures can be shown (Android with Play packs): the id, else empty. */
  pack: string
  packKind: '' | 'book' | 'adventure'
}

/** The parts whose pictures are chosen straight away, and those where a group is chosen first. */
export type PuzzleDirect = 'painted' | 'cards'
export type PuzzleGrouped = Exclude<PuzzleSource, PuzzleDirect>
export const isGrouped = (s: PuzzleSource): s is PuzzleGrouped => s !== 'painted' && s !== 'cards'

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
  const { seriesName } = useCatalogNames()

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
  const coloring = computed<PuzzleGroup[]>(() => {
    // (without a network and without a kept list there are no books: the list is empty then, not missing)
    const all = (apiBooks.state.all ?? []) as readonly ApiBook[]
    if (!all.length) return []
    const l = shelfLanguage(all)
    const out: PuzzleGroup[] = []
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
        pack: '',
        packKind: '' as const
      })
    }
    return out
  })

  /** The picture books of the store in this language. */
  const store = computed(() => storeBooks.filter((b) => storeBookIn(b, lang.value)).map((b) => ({ b, ed: storeBookEdition(b, lang.value) })))

  const books = computed<PuzzleGroup[]>(() => [
    // the look inside of a picture book is free for everybody
    ...store.value
      .filter(({ ed }) => ed.preview.length > 0)
      .map(({ b, ed }) => ({
        id: `store:${b.id}`,
        title: ed.title,
        cover: prependBaseUrl(ed.cover),
        pages: ed.preview.map((p, i) => ({ id: `store:${b.id}:${i}`, source: 'books' as const, title: ed.title, src: prependBaseUrl(p.src) })),
        pack: '',
        packKind: '' as const
      })),
    ...coloring.value
  ])

  /** The picture books that were bought: all their pages. */
  const mine = computed<PuzzleGroup[]>(() =>
    store.value
      .filter(({ b, ed }) => !!ed.digital && ownsBook(b.id))
      .map(({ b, ed }) => ({
        id: `mine:${b.id}`,
        title: ed.title,
        cover: prependBaseUrl(ed.cover),
        pages: ed.digital!.pages.map((p, i) => ({ id: `mine:${b.id}:${i}`, source: 'mine' as const, title: ed.title, src: prependBaseUrl(p.src) })),
        pack: b.id,
        packKind: 'book' as const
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

  /** The pictures of the stages of every adventure this child may open. */
  const adventures = computed<PuzzleGroup[]>(() => {
    void locale.value
    const out: PuzzleGroup[] = []
    for (const j of inBibleOrder(journeys)) {
      if (isJourneyPlusLocked(j.id)) continue
      const files = [...new Set(j.stages.flatMap((s) => [s.image, s.imageEnd]).filter((f): f is string => !!f))]
      if (!files.length) continue
      out.push({
        id: `adventure:${j.id}`,
        title: j.title,
        // (the card picture of an adventure is always there, its stage pictures may have to be fetched first)
        cover: prependBaseUrl(CARD_ART[j.id]?.front ?? files[0]!),
        pages: files.map((f, i) => ({ id: `adventure:${j.id}:${i}`, source: 'adventures' as const, title: j.title, src: prependBaseUrl(f) })),
        pack: j.id,
        packKind: 'adventure'
      })
    }
    return out
  })

  /** The pictures of the stories, one for every story, series by series. */
  const stories = computed<PuzzleGroup[]>(() => {
    const all = (apiBooks.state.all ?? []) as readonly ApiBook[]
    if (!all.length) return []
    const l = shelfLanguage(all)
    const bySeries = new Map<string, PuzzlePicture[]>()
    for (const b of all) {
      if (isColoringBook(b) || !bookIn(b, l)) continue
      const loc = l === 'en' ? b.localizations.en : b.localizations.de
      const src = pickLocalizedImage(b.previewImage, l) || pickLocalizedImage(b.coverImage, l)
      if (!loc || !src || !b.bookSeriesId) continue
      if (!bySeries.has(b.bookSeriesId)) bySeries.set(b.bookSeriesId, [])
      bySeries.get(b.bookSeriesId)!.push({ id: `story:${b.bookId}`, source: 'stories', title: loc.title, src })
    }
    return [...bySeries].map(([id, pages]) => {
      // (in the order of the series)
      const order = apiBooks.booksOfSeries(id).map((b) => `story:${b.bookId}`)
      pages.sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id))
      return { id: `series:${id}`, title: seriesName(id, id), cover: pages[0]!.src, pages, pack: '', packKind: '' as const }
    })
  })

  /** Further painted pictures of the app: "meet Jesus" and the coloring sheets that ship with it. */
  const more = computed<PuzzleGroup[]>(() => {
    const words = PUZZLE_UI[toLang(String(locale.value))]
    const group = (id: string, title: string, files: string[]): PuzzleGroup => ({
      id: `more:${id}`,
      title,
      cover: prependBaseUrl(files[0]!),
      pages: files.map((f, i) => ({ id: `more:${id}:${i}`, source: 'more' as const, title, src: prependBaseUrl(f) })),
      pack: '',
      packKind: ''
    })
    return [
      group('jesus', words.jesus, [1, 2, 3, 4, 5].map((n) => `images/jesus/schritt-${n}.webp`)),
      group('sheets', words.sheets, BUILTIN_COLORING_PAGES.map((p) => p.file))
    ]
  })

  /** The pictures that are chosen straight away (painted, cards); in the other parts a group is chosen first, then one of its pictures. */
  const bySource = computed<Record<PuzzleDirect, PuzzlePicture[]>>(() => ({ painted: painted.value, cards: cards.value }))
  const groupsOf = computed<Record<PuzzleGrouped, PuzzleGroup[]>>(() => ({
    adventures: adventures.value,
    stories: stories.value,
    books: books.value,
    mine: mine.value,
    more: more.value
  }))
  return { load, ready, bySource, groupsOf }
}
