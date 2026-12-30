/**
 * What the child painted on a page of a coloring book that is locked now (Plus ended, book not bought): it STAYS TO BE SEEN, but it cannot be painted on until Plus or the book
 * comes again (Anton 26.11.2026; before that, from 22.11.2026, such pictures were not shown at all). Nothing is deleted.
 *
 * A page is locked when it comes after the free pictures of its book (see `useBookAccess`). The screens show every painting (galleries, the book, reading the book);
 * wherever painting would go on, only the paintable ones are offered (`paintableArtworks`, `isArtworkLocked`).
 */
import { PREMIUM_TEASER, hasBook } from '@/use/usePremium'
import { freePicturesOf } from '@/use/useBookAccess'
import type { ArtworkMeta } from '@/use/useArtworks'

const KEY = 'lk-book-free-pages-v1'

function readMap(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    return raw && typeof raw === 'object' ? (raw as Record<string, number>) : {}
  } catch {
    return {}
  }
}

/** A book can have its own number of free pictures (the AdminUI): the screen of the book tells it here, so the lists of the other screens know it too. */
export function rememberFreePages(bookId: string, own: number | null | undefined) {
  try {
    const map = readMap()
    if (typeof own === 'number' && own >= 0) map[bookId] = own
    else delete map[bookId]
    localStorage.setItem(KEY, JSON.stringify(map))
  } catch {
    // no storage: the rule of the app (see `freePicturesOf`) applies
  }
}

/** True when this painting belongs to a locked page of a coloring book (a blank sheet or a free page is never locked). */
export function isArtworkLocked(meta: Pick<ArtworkMeta, 'bookId' | 'bookPage'>): boolean {
  if (!PREMIUM_TEASER) return false
  const { bookId, bookPage } = meta
  if (!bookId || !bookPage) return false
  if (hasBook(bookId)) return false
  return bookPage > freePicturesOf(bookId, readMap()[bookId])
}

/** The paintings that can be painted on: the ones on locked pages are left out (they are only looked at). */
export function paintableArtworks<T extends Pick<ArtworkMeta, 'bookId' | 'bookPage'>>(list: T[]): T[] {
  return list.filter((a) => !isArtworkLocked(a))
}
