/**
 * Anton, 5.12.2026: his newest book ("Der Gast in Simons Boot") is sold in the app. Anton, 22.12.2026: every book costs 1,99; 23.12.2026: the picture books cost 2,99 (the same in every e-book shop, 70 % royalty).
 */
import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { digitalBooks, storeBookEdition, storeBookIn, storeBooks } from '@/data/storeBooks'
import media from '@/data/bookMedia.json'
import { bookProductId } from '@/data/plusProducts'

describe('the picture books of the app', () => {
  it('all cost the same, 2,99', () => {
    expect(digitalBooks().map((b) => b.digital!.price)).toEqual(['2,99 €', '2,99 €', '2,99 €'])
  })

  it('the new book has all its pages, its file, its product and its download pack', () => {
    const book = storeBooks.find((b) => b.id === 'der-gast-in-simons-boot')!
    expect(book.printed).toBe(false)
    expect(book.digital!.pages).toHaveLength(37)
    for (const p of [...book.digital!.pages, ...book.preview!.pages, { src: book.cover }, { src: book.digital!.pdf }]) expect(existsSync(`public/${p.src}`), p.src).toBe(true)
    expect(readdirSync('public/images/buecher/boot-voll-x7q9').filter((f) => f.endsWith('.webp'))).toHaveLength(37)
    expect(bookProductId(book.id)).toBe('lambking_book_der_gast_in_simons_boot')
    expect(media.map((m) => m.id)).toContain(book.id)
  })

  it('all three picture books are English books too, with all pages and the file of the English edition', () => {
    for (const [id, count] of [['der-mann-im-baum-zachaeus', 30], ['eine-nacht-voller-freude', 40], ['der-gast-in-simons-boot', 37]] as const) {
      const book = storeBooks.find((b) => b.id === id)!
      const en = storeBookEdition(book, 'en')
      expect(storeBookIn(book, 'en')).toBe(true)
      expect(en.printed).toBe(false)
      expect(en.preview).toHaveLength(5)
      expect(en.digital!.pages).toHaveLength(count)
      for (const p of [...en.digital!.pages, ...en.preview, { src: en.cover }, { src: en.digital!.pdf }]) expect(existsSync(`public/${p.src}`), p.src).toBe(true)
      // in the same Play pack as the German pages
      const folder = media.find((m) => m.id === id)!.folder
      for (const p of [...en.digital!.pages, { src: en.digital!.pdf }]) expect(p.src.startsWith(`${folder}/`), p.src).toBe(true)
    }
  })
})
