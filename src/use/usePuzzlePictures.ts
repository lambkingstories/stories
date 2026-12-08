/**
 * Every picture of the app can be made into a puzzle (Anton 8.12.2026: "ich wähle ein Bild aus der App und das Programm macht ein Puzzle daraus").
 * Nothing is prepared for it: the program cuts the chosen picture at that moment (utils/jigsaw). Offered are: what the child has painted, the
 * pictures of the adventures, of the stories, of the pages of the books (never their covers; the bought picture books stand apart), the cards it has
 * won, "meet Jesus" and the coloring sheets of the app. They are sorted the way the child knows them (Anton 8.12.2026: "alle Bilder besser
 * sortieren"): adventures and cards by the times of the Bible, books by their kind and age, volumes rising. Only what this child may see anyway: an adventure that needs Plus and a page that is not free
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
import { EPOCHS, TIMELINE } from '@/data/adventures/timeline'
import { coloringAgeGroup, groupColoringBooks, splitColoringTitle } from '@/utils/coloringTitles'
import { sizedImage } from '@/utils/sizedImage'
import { PUZZLE_UI, type PuzzleSource } from '@/data/puzzleWords'
import { toLang } from '@/utils/lambiBrain'

export interface PuzzlePicture {
  id: string
  source: PuzzleSource
  title: string
  /** The address of the picture (a data address for a painting). */
  src: string
  /** A small version for the list (pictures of the book server); without it `src` is shown. */
  thumb?: string
  /** The name under the picture in the list, where the pictures have names of their own. */
  caption?: string
  /** The heading it stands under (cards: the time of the Bible). */
  section?: string
}

/** A book, an adventure or a series of stories, and its pictures. */
export interface PuzzleGroup {
  id: string
  title: string
  cover: string
  pages: PuzzlePicture[]
  /** The heading it stands under in the list ("Jesus", "Malbücher ab 5 Jahren"); without one there is no heading. */
  section?: string
  /** What may have to be fetched before its pictures can be shown (Android with Play packs): the id, else empty. */
  pack: string
  packKind: '' | 'book' | 'adventure'
}

/** The parts whose pictures are chosen straight away, and those where a group is chosen first. */
export type PuzzleDirect = 'painted' | 'cards'
export type PuzzleGrouped = Exclude<PuzzleSource, PuzzleDirect>
export const isGrouped = (s: PuzzleSource): s is PuzzleGrouped => s !== 'painted' && s !== 'cards'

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

  const words = computed(() => PUZZLE_UI[toLang(String(locale.value))])
  /** The heading of the time of the Bible an adventure belongs to. */
  const epochOf = (journeyId: string): string => {
    const epoch = EPOCHS.find((e) => e.id === TIMELINE.find((t) => t.id === journeyId)?.epoch)
    return epoch ? (lang.value === 'de' ? epoch.de : epoch.en) : ''
  }

  /** The coloring books, from 5 and from 9 years, volumes rising: the pages this child may use. */
  const coloring = computed<PuzzleGroup[]>(() => {
    // (without a network and without a kept list there are no books: the list is empty then, not missing)
    const all = (apiBooks.state.all ?? []) as readonly ApiBook[]
    if (!all.length) return []
    const l = shelfLanguage(all)
    const cards = []
    for (const b of all) {
      if (!isColoringBook(b) || !bookIn(b, l)) continue
      const loc = l === 'en' ? b.localizations.en : b.localizations.de
      if (!loc) continue
      const pages = coloringPagesOfBook(b, l)
      const free = pages.slice(0, allowedPages(b.bookId, 'coloring', pages.length, b.freePages))
      if (!free.length) continue
      const parts = splitColoringTitle(loc.title)
      cards.push({
        bookId: b.bookId,
        released: Date.parse(b.releaseDate ?? '') || 0,
        group: coloringAgeGroup(b, loc.title),
        parts,
        cover: pickLocalizedImage(b.previewImage, l) || pickLocalizedImage(b.coverImage, l) || free[0]!.url,
        free
      })
    }
    return groupColoringBooks(cards).flatMap((section) =>
      section.cards.map((c) => ({
        id: `book:${c.bookId}`,
        title: c.parts.name,
        section: section.group === 'from5' ? words.value.from5 : words.value.from9,
        cover: sizedImage(c.cover, 130),
        pages: c.free.map((p) => ({ id: `book:${c.bookId}:${p.n}`, source: 'books' as const, title: p.title || c.parts.name, caption: p.title, src: p.url, thumb: sizedImage(p.url, 130) })),
        pack: '',
        packKind: '' as const
      }))
    )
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
        section: words.value.pictureBooks,
        cover: prependBaseUrl(ed.cover),
        pages: ed.preview.map((p, i) => ({ id: `store:${b.id}:${i}`, source: 'books' as const, title: ed.title, src: prependBaseUrl(p.src) })),
        pack: '',
        packKind: '' as const
      })),
    ...coloring.value,
    {
      id: 'sheets',
      title: words.value.sheets,
      section: words.value.sheets,
      cover: prependBaseUrl(BUILTIN_COLORING_PAGES[0]!.file),
      pages: BUILTIN_COLORING_PAGES.map((p) => ({ id: `sheets:${p.id}`, source: 'books' as const, title: words.value.sheets, src: prependBaseUrl(p.file) })),
      pack: '',
      packKind: '' as const
    }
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
      out.push({ id: `card:${a.journey.id}:front`, source: 'cards', title: a.journey.title, section: epochOf(a.journey.id), src: prependBaseUrl(a.art.front) })
      out.push({ id: `card:${a.journey.id}:back`, source: 'cards', title: a.journey.title, section: epochOf(a.journey.id), src: prependBaseUrl(a.art.back) })
    }
    return out
  })

  /** The pictures of the stages of every adventure this child may open, by the times of the Bible; "meet Jesus" stands with the adventures of Jesus. */
  const adventures = computed<PuzzleGroup[]>(() => {
    void locale.value
    const out: PuzzleGroup[] = []
    const jesus = EPOCHS.find((e) => e.id === 'jesus')!
    const meetJesus: PuzzleGroup = {
      id: 'meet-jesus',
      title: words.value.jesus,
      section: lang.value === 'de' ? jesus.de : jesus.en,
      cover: prependBaseUrl('images/jesus/schritt-1.webp'),
      pages: [1, 2, 3, 4, 5].map((n) => ({ id: `meet-jesus:${n}`, source: 'adventures' as const, title: words.value.jesus, src: prependBaseUrl(`images/jesus/schritt-${n}.webp`) })),
      pack: '',
      packKind: ''
    }
    let met = false
    for (const j of inBibleOrder(journeys)) {
      if (isJourneyPlusLocked(j.id)) continue
      const seen = new Set<string>()
      const pages: PuzzlePicture[] = []
      for (const s of j.stages) {
        for (const file of [s.image, s.imageEnd]) {
          if (!file || seen.has(file)) continue
          seen.add(file)
          pages.push({ id: `adventure:${j.id}:${seen.size}`, source: 'adventures', title: s.title, caption: s.title, src: prependBaseUrl(file) })
        }
      }
      if (!pages.length) continue
      if (!met && epochOf(j.id) === meetJesus.section) {
        out.push(meetJesus)
        met = true
      }
      out.push({
        id: `adventure:${j.id}`,
        title: j.title,
        section: epochOf(j.id),
        // (the card picture of an adventure is always there, its stage pictures may have to be fetched first)
        cover: CARD_ART[j.id] ? prependBaseUrl(CARD_ART[j.id]!.front) : pages[0]!.src,
        pages,
        pack: j.id,
        packKind: 'adventure'
      })
    }
    if (!met) out.push(meetJesus)
    return out
  })

  /** The pictures of the stories, one for every story, series by series: those for the little ones first. */
  const SERIES_ORDER = ['die-tiere-von-talheim', 'lina-und-ben', 'frucht-agenten', 'levi-in-der-welt-der-bibel', 'der-christus-code']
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
      bySeries.get(b.bookSeriesId)!.push({ id: `story:${b.bookId}`, source: 'stories', title: loc.title, caption: loc.title, src, thumb: sizedImage(src, 130) })
    }
    const place = (id: string) => (SERIES_ORDER.indexOf(id) + 1 || SERIES_ORDER.length + 1)
    return [...bySeries]
      .sort(([a], [b]) => place(a) - place(b) || a.localeCompare(b))
      .map(([id, pages]) => {
        // (in the order of the series)
        const order = apiBooks.booksOfSeries(id).map((b) => `story:${b.bookId}`)
        pages.sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id))
        return { id: `series:${id}`, title: seriesName(id, id), cover: pages[0]!.thumb!, pages, pack: '', packKind: '' as const }
      })
  })

  /** The pictures that are chosen straight away (painted, cards); in the other parts a group is chosen first, then one of its pictures. */
  const bySource = computed<Record<PuzzleDirect, PuzzlePicture[]>>(() => ({ painted: painted.value, cards: cards.value }))
  const groupsOf = computed<Record<PuzzleGrouped, PuzzleGroup[]>>(() => ({
    adventures: adventures.value,
    stories: stories.value,
    books: books.value,
    mine: mine.value
  }))
  return { load, ready, bySource, groupsOf }
}
