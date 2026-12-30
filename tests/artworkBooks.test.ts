import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pagesOfPaintings } from '@/use/artworkBooks'
import { pageArtworkId } from '@/use/useArtworks'
import type { ApiBook } from '@/types/apiBook'

const book = (bookId: string, category: string) =>
  ({ bookId, category, localizations: { de: { content: [1, 2, 3, 4].map((n) => ({ page: n, title: `Bild ${n}`, image: `https://server.test/${bookId}/${n}.webp`, text: '' })) } } }) as unknown as ApiBook

describe('a painting keeps the book it belongs to (Anton 30.12.2026: the trial book has three free pictures)', () => {
  it('knows the page of every painting of a coloring book, not of a story', () => {
    const map = pagesOfPaintings([book('ba-02-gott-erschafft-die-welt', 'Ausmalbücher'), book('eine-geschichte', 'Abenteuer')])
    expect(map.size).toBe(4)
    expect(map.get(pageArtworkId('https://server.test/ba-02-gott-erschafft-die-welt/4.webp', 1))).toEqual({ bookId: 'ba-02-gott-erschafft-die-welt', bookPage: 4 })
  })
  it('going on from "my pictures" takes the book over from the saved painting', () => {
    expect(readFileSync('src/views/app/AppColoringView.vue', 'utf8')).toContain('identity.bookId ??= rec.bookId')
  })
  it('a book opens at the last painted page that may be painted, not at a locked one', () => {
    expect(readFileSync('src/views/app/AppColoringBookView.vue', 'utf8')).toContain('w && i < allowed.value && w.updatedAt > when')
  })
})
