/**
 * The pictures that can be made into a puzzle (Anton 8.12.2026: "aus den Malbildern oder aus den gekauften Büchern oder aus den freigeschalteten
 * Sammelkarten"): what the child has painted, the covers of the books it may use in full, and the cards it has won (front and back). Nothing new
 * is painted for it and nothing leaves the device.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import useApiBooks from '@/use/useApiBooks'
import { isBookLocked } from '@/use/useBookAccess'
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

  const books = computed<PuzzlePicture[]>(() => {
    // (without a network and without a kept list there are no books: the list is empty then, not missing)
    const all = (apiBooks.state.all ?? []) as readonly ApiBook[]
    if (!all.length) return []
    const lang = shelfLanguage(all)
    const out: PuzzlePicture[] = []
    for (const b of all) {
      if (!bookIn(b, lang)) continue
      const loc = lang === 'en' ? b.localizations.en : b.localizations.de
      if (!loc) continue
      const coloring = isColoringBook(b)
      const total = coloring ? coloringPagesOfBook(b, lang).length : loc.content.length
      if (coloring && isBookLocked(b.bookId, 'coloring', total, b.freePages)) continue
      const src = pickLocalizedImage(b.previewImage, lang) || pickLocalizedImage(b.coverImage, lang)
      if (src) out.push({ id: `book:${b.bookId}`, source: 'books', title: loc.title, src })
    }
    return out
  })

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

  const bySource = computed<Record<PuzzleSource, PuzzlePicture[]>>(() => ({ painted: painted.value, books: books.value, cards: cards.value }))
  return { load, ready, bySource }
}
