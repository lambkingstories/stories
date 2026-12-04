/**
 * "Lesen" has three areas (Stories, Books, Malbücher): every book belongs to exactly one, and the three views are mounted and
 * used (Pug templates are not checked by the type checker).
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { BOOKS_SERIES_ID, booksOfArea, readingAreaOf } from '@/utils/readingAreas'
import { storeBooks } from '@/data/storeBooks'

const push = vi.fn()
const replace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, name: 'app-read' }),
  useRouter: () => ({
    push,
    replace,
    back: vi.fn(),
    resolve: (to: { name: string }) => ({ path: '/' + to.name }),
    beforeEach: vi.fn(),
    afterEach: vi.fn(),
    onError: vi.fn()
  })
}))

const openExternal = vi.fn()
vi.mock('@/utils/openExternal', () => ({ openExternal: (...a: unknown[]) => openExternal(...a) }))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })

let warnings: string[] = []
beforeEach(() => {
  warnings = []
  push.mockClear()
  replace.mockClear()
  openExternal.mockClear()
  vi.spyOn(console, 'warn').mockImplementation((...a) => {
    warnings.push(a.map(String).join(' '))
  })
  vi.spyOn(console, 'error').mockImplementation((...a) => {
    warnings.push('ERROR ' + a.map(String).join(' '))
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('the area of a book', () => {
  it('puts coloring books into Malbücher, books of the store series into Books and everything else into Stories', () => {
    expect(readingAreaOf({ kind: 'coloring' })).toBe('coloring')
    expect(readingAreaOf({ category: 'Ausmalbücher', bookSeriesId: 'bibelgeschichten-zum-ausmalen' })).toBe('coloring')
    expect(readingAreaOf({ category: 'Ausmahlbücher' })).toBe('coloring')
    expect(readingAreaOf({ category: 'Gute Nacht Geschichten', bookSeriesId: 'die-tiere-von-talheim' })).toBe('stories')
    expect(readingAreaOf({ category: 'Abenteuer', bookSeriesId: 'levi-in-der-welt-der-bibel' })).toBe('stories')
    expect(readingAreaOf({ category: 'Bilderbuch', bookSeriesId: BOOKS_SERIES_ID })).toBe('books')
    expect(readingAreaOf(null)).toBe('stories')
  })

  it('never loses a book: the three areas together are the whole list', () => {
    const list = [
      { bookId: 'a', category: 'Gute Nacht Geschichten', bookSeriesId: 'x' },
      { bookId: 'b', category: 'Ausmalbücher', bookSeriesId: 'y' },
      { bookId: 'c', category: 'Bilderbuch', bookSeriesId: BOOKS_SERIES_ID },
      { bookId: 'd', kind: 'story', category: 'Ausmalbücher', bookSeriesId: 'z' }
    ]
    const parts = [...booksOfArea(list, 'stories'), ...booksOfArea(list, 'books'), ...booksOfArea(list, 'coloring')]
    expect(parts.map((b) => b.bookId).sort()).toEqual(['a', 'b', 'c', 'd'])
    expect(booksOfArea(list, 'coloring').map((b) => b.bookId)).toEqual(['b'])
  })
})

describe('Lesen: the front door', () => {
  it('shows the tiles that lead to Stories, Books, Malbücher and Good night', async () => {
    const { default: View } = await import('@/views/app/AppReadView.vue')
    const wrapper = mount(View, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    const doors = wrapper.findAll('.door')
    expect(doors.map((d) => d.find('.door-title').text())).toEqual(['Geschichten', 'Bücher', 'Malbücher', 'Gute Nacht'])
    const routes = ['app-all-books', 'app-books', 'app-coloring-books', 'app-goodnight']
    for (let i = 0; i < doors.length; i++) {
      push.mockClear()
      await doors[i]!.trigger('click')
      // the door of the coloring books carries `from=read`, so that the tab bar keeps "Lesen" (Anton 22.11.2026)
      expect(push).toHaveBeenCalledWith(routes[i] === 'app-coloring-books' ? { name: routes[i], query: { from: 'read' } } : { name: routes[i] })
    }
    expect(warnings.filter((w) => /not defined on instance|is not a function|ERROR/.test(w))).toEqual([])
  })

  it('has English words for every tile', () => {
    const en = (messages as Record<string, { app: { read: Record<string, string> } }>).en.app.read
    for (const k of ['hubTitle', 'storiesTitle', 'booksTitle', 'coloringTitle', 'storeNote', 'storeButton']) expect(en[k], k).toBeTruthy()
  })
})

describe('Books', () => {
  it('shows "Zachäus begegnet Jesus" with the store note, and the button leaves the app through openExternal', async () => {
    vi.doMock('@/use/useApiBooks', () => ({ default: () => ({ state: { all: [] }, loadAllBooks: vi.fn() }) }))
    vi.resetModules()
    const { default: View } = await import('@/views/app/AppBooksView.vue')
    const wrapper = mount(View, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain('Zachäus begegnet Jesus')
    expect(wrapper.text()).toContain('Manche dieser Bücher gibt es auch gedruckt in unserem Store')
    await wrapper.find('.book-store').trigger('click')
    expect(openExternal).toHaveBeenCalledWith(storeBooks[0]!.url)
    expect(storeBooks[0]!.url).toBe('https://lambking.store/buch/der-mann-im-baum-zachaeus-begegnet-jesus/')
    expect(warnings.filter((w) => /not defined on instance|is not a function|ERROR/.test(w))).toEqual([])
    vi.doUnmock('@/use/useApiBooks')
  })
})

describe('Books: the preview of "Zachäus begegnet Jesus"', () => {
  it('has a preview button that opens the look inside', async () => {
    vi.doMock('@/use/useApiBooks', () => ({ default: () => ({ state: { all: [] }, loadAllBooks: vi.fn() }) }))
    vi.resetModules()
    const { default: View } = await import('@/views/app/AppBooksView.vue')
    const wrapper = mount(View, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    push.mockClear()
    await wrapper.find('.book-preview').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'app-book-preview', params: { bookId: 'der-mann-im-baum-zachaeus' } })
    expect(warnings.filter((w) => /not defined on instance|is not a function|ERROR/.test(w))).toEqual([])
  })
})

describe('Books: the preview of the history book is gone (Anton 22.11.2026)', () => {
  it('shows the picture books of the store (Zachäus and, since 27.11.2026, "Eine Nacht voller Freude"), each with its store button and no "coming soon" book', async () => {
    vi.doMock('@/use/useApiBooks', () => ({ default: () => ({ state: { all: [] }, loadAllBooks: vi.fn() }) }))
    vi.resetModules()
    const { default: View } = await import('@/views/app/AppBooksView.vue')
    const wrapper = mount(View, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    const cards = wrapper.findAll('.book-card')
    expect(cards).toHaveLength(3)
    expect(wrapper.text()).toContain('Eine Nacht voller Freude')
    // Band 2 is sold in the app only, as long as the printed book is not in the store (5.12.2026)
    expect(wrapper.text()).toContain('Der Gast in Simons Boot')
    expect(cards[2]!.find('.book-store').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Völker der Bibel')
    expect(wrapper.find('.book-soon').exists()).toBe(false)
    expect(cards[0]!.find('.book-store').exists()).toBe(true)
  })
})
