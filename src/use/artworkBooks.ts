/** Which painting belongs to which page of which coloring book, and paintings that have lost this are put right (see `nameBookPages`). */
import { nameBookPages, pageArtworkId } from '@/use/useArtworks'
import type { ApiBook } from '@/types/apiBook'
import { booksOfArea } from '@/utils/readingAreas'
import { coloringPagesOfBook } from '@/utils/coloringBook'

export function pagesOfPaintings(books: readonly ApiBook[]): Map<string, { bookId: string; bookPage: number }> {
  const map = new Map<string, { bookId: string; bookPage: number }>()
  for (const book of booksOfArea([...books], 'coloring')) for (const lang of ['de', 'en'] as const) for (const p of coloringPagesOfBook(book, lang)) map.set(pageArtworkId(p.url, 1), { bookId: book.bookId, bookPage: p.n })
  return map
}

export const repairPaintings = (books: readonly ApiBook[]): Promise<number> => nameBookPages(pagesOfPaintings(books))
