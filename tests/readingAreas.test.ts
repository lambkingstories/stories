/**
 * "Lesen" has three areas (Stories, Books, Malbücher): every book belongs to exactly one, and the three views are mounted and
 * used (Pug templates are not checked by the type checker).
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { BOOKS_SERIES_ID, booksOfArea, readingAreaOf } from '@/utils/readingAreas'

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

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })

let warnings: string[] = []
beforeEach(() => {
  warnings = []
  push.mockClear()
  replace.mockClear()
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
  it('shows Lambys Bibliothek on top and below it the tiles that lead to Stories and Good night (Anton 29.12.2026)', async () => {
    const { default: View } = await import('@/views/app/AppReadView.vue')
    const wrapper = mount(View, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    const doors = wrapper.findAll('.door')
    expect(doors.map((d) => d.find('.door-title').text())).toEqual(['Geschichten', 'Gute Nacht'])
    const routes = ['app-all-books', 'app-goodnight']
    for (let i = 0; i < doors.length; i++) {
      push.mockClear()
      await doors[i]!.trigger('click')
      expect(push).toHaveBeenCalledWith({ name: routes[i] })
    }
    const shelf = wrapper.find('.lib-shelf')
    expect(shelf.exists()).toBe(true)
    expect(shelf.element.compareDocumentPosition(doors[0]!.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    for (const [id, to] of [['library-open', { name: 'app-library' }], ['library-discover', { name: 'app-library', query: { part: 'neu' } }], ['library-parents', { name: 'app-buy-books' }]] as const) {
      push.mockClear()
      await shelf.find(`[data-test="${id}"]`).trigger('click')
      expect(push, id).toHaveBeenCalledWith(to)
    }
    expect(shelf.text()).not.toMatch(/€|kauf dir|Kaufen/i)
    expect(warnings.filter((w) => /not defined on instance|is not a function|ERROR/.test(w))).toEqual([])
  })

  it('has English words for every tile', () => {
    const en = (messages as Record<string, { app: { read: Record<string, string> } }>).en.app.read
    for (const k of ['hubTitle', 'storiesTitle', 'booksTitle', 'coloringTitle']) expect(en[k], k).toBeTruthy()
  })
})
