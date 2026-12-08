/**
 * The reader of the digital picture book (`BookFlip`): two pages at a time when the phone lies on its side (the cover alone on the right), one page when it
 * stands upright, a page that turns under the finger, the page kept when the phone is turned, and nothing but a back button on top.
 */
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import BookFlip from '@/components/molecules/BookFlip.vue'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const pages = Array.from({ length: 7 }, (_, i) => `p/seite-${i + 1}.webp`)

function size(w: number, h: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true })
  window.dispatchEvent(new Event('resize'))
}

const open = () => mount(BookFlip, { global: { plugins: [i18n] }, props: { pages }, attachTo: document.body })
type Reader = { go: (d: 1 | -1) => void }
const go = (w: ReturnType<typeof open>, d: 1 | -1) => (w.vm as unknown as Reader).go(d)
// only the views that are shown count; the ones next door lie almost invisible behind them
const SHOWN = '.pt-layer:not([style*=\"opacity: 0.01\"])'
const src = (sel: string) => document.body.querySelector(`${SHOWN} ${sel} img`)?.getAttribute('src') ?? null
const turn = (ms = 1000) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => setTimeout(() => cb(0), 0) as unknown as number)
  size(900, 400)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('BookFlip, lying on its side', () => {
  it('shows the cover alone on the right, then the pages two by two', async () => {
    const w = open()
    expect(src('.bf-right')).toBe('p/seite-1.webp')
    expect(src('.bf-left')).toBeNull()
    go(w, 1)
    await turn()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    expect(src('.bf-right')).toBe('p/seite-3.webp')
    go(w, 1)
    await turn()
    go(w, 1)
    await turn()
    // 7 pages: the spreads are 2/3, 4/5 and 6/7
    expect(src('.bf-left')).toBe('p/seite-6.webp')
    expect(src('.bf-right')).toBe('p/seite-7.webp')
    // the end: nothing happens
    go(w, 1)
    expect(document.body.querySelector('.pt-sheet.is-on')).toBeNull()
    w.unmount()
  })

  it('the old right page slides over as a sheet, the new pages come out behind its edge', async () => {
    const w = open()
    go(w, 1)
    await turn()
    go(w, 1)
    await turn(200)
    const sheet = document.body.querySelector<HTMLElement>('.pt-sheet.is-on')!
    expect(sheet.classList.contains('is-fwd')).toBe(true)
    // the leaf is painted from the old spread (view 1: pages 2 and 3), pushed to the left
    expect(sheet.dataset.view).toBe('1')
    expect(Number(sheet.dataset.shift)).toBeLessThan(0)
    expect(document.body.querySelector('.pt-canvas')).not.toBeNull()
    // underneath: the old spread to the left of the edge, the new one to the right of it
    const layers = [...document.body.querySelectorAll<HTMLElement>(SHOWN)]
    expect(layers).toHaveLength(2)
    expect(layers[0]!.querySelector('.bf-left img')?.getAttribute('src')).toBe('p/seite-2.webp')
    expect(layers[1]!.querySelector('.bf-right img')?.getAttribute('src')).toBe('p/seite-5.webp')
    expect(layers[0]!.style.clipPath).toContain('inset(')
    const staying = layers[1]!
    // no second turn while the sheet is on its way
    go(w, 1)
    await turn()
    expect(src('.bf-left')).toBe('p/seite-4.webp')
    // the view that came is not built anew (that would flash)
    expect(document.body.querySelector(SHOWN)).toBe(staying)
    // and back
    go(w, -1)
    await turn(200)
    expect(document.body.querySelector('.pt-sheet.is-on')!.classList.contains('is-back')).toBe(true)
    await turn()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    w.unmount()
  })

  it('follows the finger: pulled far enough it turns, pulled a little it goes back, and it can be pulled back again', async () => {
    // before the book is there: a clock set back afterwards would make the handlers ignore the events
    vi.setSystemTime(10_000)
    const w = open()
    const root = w.find('.bf-root')
    const at = (x: number) => [{ clientX: x, clientY: 200 }]
    const sheetAt = () => document.body.querySelector<HTMLElement>('.pt-sheet.is-on')?.dataset.shift ?? null
    await root.trigger('touchstart', { touches: at(700) })
    await root.trigger('touchmove', { touches: at(610) })
    // the sheet is as far as the finger (without the first pixels)
    expect(sheetAt()).toBe('-80')
    // and stays there while the finger rests
    await turn(2000)
    expect(sheetAt()).toBe('-80')
    await root.trigger('touchmove', { touches: at(660) })
    expect(sheetAt()).toBe('-30')
    await turn(500)
    await root.trigger('touchend', { touches: [], changedTouches: at(660) })
    await turn()
    expect(sheetAt()).toBeNull()
    expect(src('.bf-right')).toBe('p/seite-1.webp')
    // now far enough
    await root.trigger('touchstart', { touches: at(700) })
    await root.trigger('touchmove', { touches: at(300) })
    await turn(500)
    await root.trigger('touchend', { touches: [], changedTouches: at(300) })
    await turn()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    w.unmount()
  })

  it('has only a back button, and it asks to close; the arrow keys and a tap on an edge turn the page', async () => {
    const w = open()
    expect(document.body.querySelectorAll('button')).toHaveLength(1)
    document.body.querySelector<HTMLButtonElement>('.bf-back')!.click()
    expect(w.emitted('close')).toHaveLength(1)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    await turn()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    await w.find('.bf-root').trigger('click', { clientX: 20 })
    await turn()
    expect(src('.bf-right')).toBe('p/seite-1.webp')
    // the middle does nothing
    await w.find('.bf-root').trigger('click', { clientX: 450 })
    expect(document.body.querySelector('.pt-sheet.is-on')).toBeNull()
    w.unmount()
  })
})

describe('BookFlip, standing upright', () => {
  it('shows one page as large as the screen allows and keeps the page when the phone is turned', async () => {
    const w = open()
    go(w, 1)
    await turn()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    size(400, 800)
    await turn(10)
    expect(document.body.querySelector('.bf-single')).not.toBeNull()
    expect(src('.bf-single')).toBe('p/seite-2.webp')
    const book = document.body.querySelector<HTMLElement>('.bf-book')!
    expect(book.style.width).toBe('400px')
    expect(book.style.height).toBe('400px')
    go(w, 1)
    await turn(200)
    // the old page slides away to the left, the next one lies underneath
    // painted from the page that is left (view 1)
    expect(document.body.querySelector<HTMLElement>('.pt-sheet.is-on')?.dataset.view).toBe('1')
    expect([...document.body.querySelectorAll(`${SHOWN} img`)].map((i) => i.getAttribute('src'))).toEqual(['p/seite-2.webp', 'p/seite-3.webp'])
    await turn()
    expect(src('.bf-single')).toBe('p/seite-3.webp')
    go(w, -1)
    await turn(200)
    // back: the page before comes in again
    expect(document.body.querySelector<HTMLElement>('.pt-sheet.is-on')?.dataset.view).toBe('1')
    await turn()
    expect(src('.bf-single')).toBe('p/seite-2.webp')
    // back on its side: page 2 is the left page of the spread 2/3
    size(900, 400)
    await turn(10)
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    w.unmount()
  })

  it('changes the page at once where the person wants less movement', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    const w = open()
    go(w, 1)
    await turn(0)
    expect(document.body.querySelector('.pt-sheet.is-on')).toBeNull()
    expect(src('.bf-left')).toBe('p/seite-2.webp')
    w.unmount()
  })
})

describe('BookFlip with upright pages (a coloring book, Anton 22.11.2026)', () => {
  const openUpright = (ratio: number) => mount(BookFlip, { global: { plugins: [i18n] }, props: { pages, ratio }, attachTo: document.body })

  it('lying on its side the two upright pages are as high as the screen allows and as wide as their shape says', () => {
    size(900, 400)
    const w = openUpright(0.75)
    const book = document.body.querySelector<HTMLElement>('.bf-book')!
    // the height is 400, one page is 300 wide, a spread 600
    expect(book.style.height).toBe('400px')
    expect(book.style.width).toBe('600px')
    w.unmount()
  })

  it('standing upright one upright page fills the width (or the height, where that is smaller)', () => {
    size(300, 800)
    const w = openUpright(0.75)
    const book = document.body.querySelector<HTMLElement>('.bf-book')!
    expect(book.style.width).toBe('300px')
    expect(book.style.height).toBe('400px')
    w.unmount()
  })

  it('stays square without a shape', () => {
    size(900, 400)
    const w = mount(BookFlip, { global: { plugins: [i18n] }, props: { pages }, attachTo: document.body })
    const book = document.body.querySelector<HTMLElement>('.bf-book')!
    expect(book.style.width).toBe('800px')
    expect(book.style.height).toBe('400px')
    w.unmount()
  })
})

describe('BookFlip with pages of words (reading a coloring book, Anton 22.11.2026)', () => {
  const text = (n: number) => ({ text: { no: n, total: 2, title: `Titel ${n}`, reference: '1. Mose 1', text: `Worte ${n}` } })
  // the cover, then for every picture its words first
  const mixed = ['cover.webp', text(1), 'bild-1.webp', text(2), 'bild-2.webp']
  const openMixed = () => mount(BookFlip, { global: { plugins: [i18n] }, props: { pages: mixed, ratio: 0.75 }, attachTo: document.body })

  it('lying on its side the words are on the left and the picture on the right, after the cover', async () => {
    size(900, 400)
    const w = openMixed()
    expect(src('.bf-right')).toBe('cover.webp')
    go(w, 1)
    await turn()
    expect(document.body.querySelector('.bf-left [data-test="book-text-page"]')?.textContent).toContain('Titel 1')
    expect(src('.bf-right')).toBe('bild-1.webp')
    go(w, 1)
    await turn()
    expect(document.body.querySelector('.bf-left [data-test="book-text-page"]')?.textContent).toContain('Worte 2')
    expect(src('.bf-right')).toBe('bild-2.webp')
    w.unmount()
  })

  it('standing upright the words come first and then the picture', async () => {
    size(400, 800)
    const w = openMixed()
    expect(src('.bf-single')).toBe('cover.webp')
    go(w, 1)
    await turn()
    expect(document.body.querySelector('.bf-single [data-test="book-text-page"]')?.textContent).toContain('Titel 1')
    go(w, 1)
    await turn()
    expect(src('.bf-single')).toBe('bild-1.webp')
    w.unmount()
  })

  it('the blurred ground is the nearest picture while only words are on show', async () => {
    size(400, 800)
    const w = openMixed()
    go(w, 1)
    await turn()
    // the newest ground lies on top; it comes in softly
    await turn(200)
    const grounds = [...document.body.querySelectorAll<HTMLElement>('.bf-bg')]
    expect(grounds[grounds.length - 1]!.style.backgroundImage).toContain('bild-1.webp')
    w.unmount()
  })
})

describe('BookFlip, the ground and turning the phone (Anton 6.12.2026)', () => {
  it('the blurred ground changes softly: the new picture comes in over the old one in the upper ground, then the lower one takes it over', async () => {
    const w = open()
    const base = () => document.body.querySelector<HTMLElement>('.bf-bg.is-base')!.style.backgroundImage
    const over = () => document.body.querySelector<HTMLElement>('.bf-bg.is-over')!
    expect(document.body.querySelectorAll('.bf-bg')).toHaveLength(2)
    expect(base()).toContain('seite-1')
    go(w, 1)
    await turn(700)
    // the new one is on the way in, the old one is still there under it
    expect(over().style.backgroundImage).toContain('seite-3')
    expect(over().classList.contains('is-in')).toBe(true)
    expect(base()).toContain('seite-1')
    await turn(2000)
    expect(base()).toContain('seite-3')
    expect(over().classList.contains('is-in')).toBe(false)
    // never a ground made anew
    expect(document.body.querySelectorAll('.bf-bg')).toHaveLength(2)
    w.unmount()
  })

  it('turned quickly page after page only the newest picture is waited for, and the ground never goes away', async () => {
    const w = open()
    for (let i = 0; i < 3; i++) {
      go(w, 1)
      await turn(700)
    }
    expect(document.body.querySelectorAll('.bf-bg')).toHaveLength(2)
    await turn(4000)
    expect(document.body.querySelector<HTMLElement>('.bf-bg.is-base')!.style.backgroundImage).toContain('seite-7')
    w.unmount()
  })

  it('finds out that the phone has been turned, also when it reports the new size late', async () => {
    size(400, 900)
    const w = open()
    expect(document.body.querySelector('.bf-single')).not.toBeNull()
    // the phone is turned: first only the signal comes, the size a moment later
    window.dispatchEvent(new Event('orientationchange'))
    Object.defineProperty(window, 'innerWidth', { value: 900, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 400, configurable: true })
    await turn(1000)
    expect(document.body.querySelector('.bf-single')).toBeNull()
    expect(document.body.querySelector('.bf-book.is-double')).not.toBeNull()
    w.unmount()
  })
})

describe('BookFlip, a whole book with its back', () => {
  const book = (n: number) => mount(BookFlip, { global: { plugins: [i18n] }, props: { pages: Array.from({ length: n }, (_, i) => `p/seite-${i + 1}.webp`), backCover: true }, attachTo: document.body })
  const white = (side: string) => !!document.body.querySelector(`${SHOWN} ${side} [data-test="book-blank-page"]`)
  const forward = async (w: ReturnType<typeof open>, times: number) => {
    for (let i = 0; i < times; i++) {
      go(w, 1)
      await turn()
    }
  }

  it('lying on its side: the last page is white, and turning it shows the back alone', async () => {
    // cover, three pages, back
    const w = book(5)
    await forward(w, 2)
    expect(src('.bf-left')).toBe('p/seite-4.webp')
    expect(white('.bf-right')).toBe(true)
    await forward(w, 1)
    expect(src('.bf-left')).toBe('p/seite-5.webp')
    expect(document.body.querySelector(`${SHOWN} .bf-right`)).toBeNull()
    w.unmount()
  })

  it('where the last spread is full, a white spread comes before the back', async () => {
    // cover, four pages, back
    const w = book(6)
    await forward(w, 3)
    expect(white('.bf-left')).toBe(true)
    expect(white('.bf-right')).toBe(true)
    await forward(w, 1)
    expect(src('.bf-left')).toBe('p/seite-6.webp')
    // turned upright the back stays the back, and one white page lies before it
    size(400, 900)
    await turn()
    expect(src('.bf-single')).toBe('p/seite-6.webp')
    go(w, -1)
    await turn()
    expect(white('.bf-single')).toBe(true)
    go(w, -1)
    await turn()
    expect(src('.bf-single')).toBe('p/seite-5.webp')
    w.unmount()
  })
})
