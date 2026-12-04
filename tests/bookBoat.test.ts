/**
 * Anton, 5.12.2026: his newest book ("Der Gast in Simons Boot") is sold in the app, and every picture book costs 3,50.
 */
import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { digitalBooks, storeBooks } from '@/data/storeBooks'
import media from '@/data/bookMedia.json'
import { bookProductId } from '@/data/plusProducts'

describe('the picture books of the app', () => {
  it('all cost the same, 3,50', () => {
    expect(digitalBooks().map((b) => b.digital!.price)).toEqual(['3,50 €', '3,50 €', '3,50 €'])
  })

  it('the new book has all its pages, its file, its product and its download pack', () => {
    const book = storeBooks.find((b) => b.id === 'der-gast-in-simons-boot')!
    expect(book.printed).toBe(false)
    expect(book.digital!.pages).toHaveLength(37)
    for (const p of [...book.digital!.pages, ...book.preview!.pages, { src: book.cover }, { src: book.digital!.pdf }]) expect(existsSync(`public/${p.src}`), p.src).toBe(true)
    expect(readdirSync('public/images/buecher/boot-voll-x7q9')).toHaveLength(37)
    expect(bookProductId(book.id)).toBe('lambking_book_der_gast_in_simons_boot')
    expect(media.map((m) => m.id)).toContain(book.id)
  })
})
