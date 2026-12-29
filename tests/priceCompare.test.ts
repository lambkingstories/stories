import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { priceNumber, yearIsCheaper } from '@/utils/priceCompare'

describe('prices of the stores, country by country', () => {
  it('are read from the text the store gives', () => {
    expect(priceNumber('2,99 €')).toBe(2.99)
    expect(priceNumber('$29.99')).toBe(29.99)
    expect(priceNumber('US$ 0.99')).toBe(0.99)
    expect(priceNumber('4.400 CRC')).toBe(4400)
    expect(priceNumber('269,99 Kč')).toBe(269.99)
    expect(priceNumber('1.234,50 €')).toBe(1234.5)
    expect(priceNumber('₩11,000')).toBe(11000)
    expect(priceNumber('')).toBeNull()
  })

  it('"cheapest" is said for the year only where it is true', () => {
    expect(yearIsCheaper('29,99 €', '2,99 €')).toBe(true)
    expect(yearIsCheaper('9,99 €', '0,99 €')).toBe(true)
    expect(yearIsCheaper('29,99 €', '0,99 €')).toBe(false)
    expect(yearIsCheaper(undefined, '0,99 €')).toBe(false)
  })

  it('no screen shows a fixed euro price where the store knows the price of the country', () => {
    const book = readFileSync('src/views/app/AppColoringBookView.vue', 'utf-8')
    expect(book).not.toContain('{{ plusOffer.month }}')
    expect(book).not.toContain('{{ plusOffer.year }}')
    expect(readFileSync('src/views/app/AppPlusView.vue', 'utf-8')).toContain('yearIsCheaper(')
    // the sheet and the book page show no Plus price at all: the page of Plus shows it after a tap (Anton 9.12.2026)
    for (const f of ['src/views/app/AppColoringBookView.vue', 'src/components/molecules/PremiumSheet.vue']) {
      expect(readFileSync(f, 'utf-8'), f).not.toMatch(/shownPrice\('(month|year)'/)
    }
  })

  it('in the app a price comes from the store or says "loading": never the euro number of the page (Anton and Dot, 7.12.2026)', () => {
    for (const f of ['src/views/app/AppColoringBookView.vue', 'src/views/app/AppPlusView.vue', 'src/components/molecules/PremiumSheet.vue', 'src/views/app/AppBuyBooksView.vue']) {
      const src = readFileSync(f, 'utf-8')
      expect(src, f).toContain('shownPrice(')
      expect(src, f).not.toMatch(/\?\? *(plusOffer|book\.value\.digital\.price)/)
    }
    const store = readFileSync('src/use/usePurchases.ts', 'utf-8')
    expect(store).toContain('prices.value[key] ?? (PURCHASES_AVAILABLE ? loading : pageText)')
    // and the pages with prices for parents have no tab bar over them
    const app = readFileSync('src/App.vue', 'utf-8')
    expect(app.slice(app.indexOf('const NAV_ROUTES'), app.indexOf('const showAppNav'))).not.toMatch(/^\s*'app-(plus|buy-books)',/m)
  })
})
