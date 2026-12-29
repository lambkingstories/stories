/**
 * "Lambys Bibliothek" (Anton 29.12.2026): what the family has stands first and opens at once; a new book has a page to look inside and to listen, without a price;
 * prices and buying are on the page for parents, behind the parental gate, which is asked once.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { existsSync } from 'node:fs'
import { createI18n } from 'vue-i18n'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'

const h = vi.hoisted(() => {
  vi.stubEnv('VITE_PREMIUM_TEASER', 'true')
  vi.stubEnv('VITE_PLUS', '')
  vi.stubEnv('VITE_PLUS_TEST', 'true')
  return { push: vi.fn(), back: vi.fn(), replace: vi.fn(async () => {}), gate: vi.fn(async () => true), cancel: vi.fn(), after: vi.fn((cb: () => void) => (setTimeout(cb), () => {})), state: { all: [] as unknown[] | null, listReady: true, listFailed: false, listLoading: false }, load: vi.fn(async () => []), external: vi.fn(), route: { name: 'app-library', params: {} as Record<string, string>, query: {} as Record<string, string> } }
})
vi.mock('vue-router', () => ({
  useRoute: () => h.route,
  useRouter: () => ({ push: h.push, back: h.back, replace: h.replace, resolve: (to: { name: string; params?: { bookId?: string } }) => ({ path: '/' + [to.name, to.params?.bookId].filter(Boolean).join('/') }), beforeEach: vi.fn(), afterEach: h.after, onError: vi.fn(), options: { history: { state: {} } } })
}))
vi.mock('@/use/useParentalGate', () => ({ requireParent: h.gate, GATE_REQUIRED: true, default: () => ({ cancel: h.cancel }) }))
vi.mock('@/utils/openExternal', () => ({ openExternal: (...a: unknown[]) => h.external(...a) }))
vi.mock('@/use/useUserDb', () => ({ default: () => ({ storeUser: vi.fn() }) }))
const NOAH = 'ba-03-noah-die-arche-und-der-regenbogen'
const FREE = 'ba-02-gott-erschafft-die-welt'
vi.mock('@/use/useApiBooks', () => {
  const book = (bookId: string, title: string) => ({
    bookId, kind: 'coloring', category: 'Ausmalbücher', releaseDate: '2026-10-01',
    localizations: { de: { title, shortDescription: `Über ${title}` } },
    previewImage: { de: 'x.webp' },
    coloringPages: { de: [1, 2, 3].map((n) => ({ url: `${bookId}/${n}.webp`, title: `Bild ${n}`, text: `Text ${n}`, reference: '' })) }
  })
  const all = [book('ba-02-gott-erschafft-die-welt', 'Gott erschafft die Welt'), book('ba-03-noah-die-arche-und-der-regenbogen', 'Noah')]
  h.state.all = all
  return { default: () => ({ state: h.state, loadAllBooks: h.load, loadBook: vi.fn(async (id: string) => all.find((b) => b.bookId === id)) }) }
})

import { storeBookEdition, storeBooks } from '@/data/storeBooks'
import { isMine, openRoute, sortMine, type LibraryBook } from '@/use/useLibrary'
import useLookedInside from '@/use/useLookedInside'
import { setTestBook } from '@/use/usePremium'
import usePurchases from '@/use/usePurchases'
import { pictureVoice } from '@/utils/bookVoice'

const ZACH = 'der-mann-im-baum-zachaeus'
const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body }
const show = async (load: () => Promise<{ default: unknown }>, name: string, params = {}, query = {}) => {
  h.route = { name, params, query }
  const w = mount((await load()).default as never, opts)
  await flushPromises()
  return w
}
const library = (query = {}) => show(() => import('@/views/app/AppLibraryView.vue'), 'app-library', {}, query)
const page = (bookId: string) => show(() => import('@/views/app/AppLibraryBookView.vue'), 'app-library-book', { bookId })
const buyPage = (query = {}) => show(() => import('@/views/app/AppBuyBooksView.vue'), 'app-buy-books', {}, query)

let plays: string[] = []
beforeEach(() => {
  plays = []
  vi.clearAllMocks()
  h.gate.mockImplementation(async () => true)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    plays.push(this.src)
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => {
  for (const id of [ZACH, NOAH, FREE]) setTestBook(id, false)
  useLookedInside().clear()
  document.body.innerHTML = ''
})

describe('the rules', () => {
  const b = (id: string, own: LibraryBook['own'] = 'owned') => ({ id, own }) as LibraryBook
  it('puts what was used last in front and keeps the order of the shelf otherwise', () => {
    expect(sortMine([b('a'), b('b'), b('c')], { c: 5, b: 9 }).map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
  it('opens a picture book for reading and a coloring book as a book of "Lesen"', () => {
    expect(openRoute({ id: 'a', kind: 'picture' })).toEqual({ name: 'app-book-read', params: { bookId: 'a' } })
    expect(openRoute({ id: 'a', kind: 'coloring' })).toEqual({ name: 'app-coloring-book', params: { bookId: 'a' }, query: { from: 'read' } })
    expect([b('a', 'free'), b('a', 'locked')].map(isMine)).toEqual([true, false])
  })
  it('has a recording for every sample page, German and English, and it exists as a file', () => {
    for (const s of storeBooks) for (const lang of ['de', 'en'] as const) {
      const ed = storeBookEdition(s, lang)
      if (!ed.digital) continue
      expect(ed.sample, s.id).toHaveLength(ed.preview.length)
      for (const n of ed.sample) {
        const src = pictureVoice(s.id, lang, n)
        expect(src, `${s.id} ${lang} ${n}`).toBeTruthy()
        expect(existsSync(`public/${src}`), src!).toBe(true)
      }
    }
  })
})

describe('the library', () => {
  it('shows the free book as mine and everything else as new, without a price', async () => {
    const w = await library()
    expect(w.findAll('.library-part').map((p) => p.attributes('data-part'))).toEqual(['mine', 'fresh'])
    expect(w.findAll('[data-part="mine"] li').map((l) => l.attributes('data-book-id'))).toEqual([FREE])
    expect(w.findAll('[data-part="fresh"] li').map((l) => l.attributes('data-book-id'))).toEqual([...storeBooks.map((b) => b.id), NOAH])
    expect(w.text()).not.toMatch(/€|wird geladen/)
    w.unmount()
  })
  it('opens my book at once and a new one on its page; a bought book moves over', async () => {
    const w = await library()
    await w.find(`li[data-book-id="${FREE}"] button`).trigger('click')
    expect(h.push).toHaveBeenLastCalledWith({ name: 'app-coloring-book', params: { bookId: FREE }, query: { from: 'read' } })
    await w.find(`li[data-book-id="${ZACH}"] button`).trigger('click')
    expect(h.push).toHaveBeenLastCalledWith({ name: 'app-library-book', params: { bookId: ZACH } })
    setTestBook(ZACH, true)
    await nextTick()
    expect(w.find(`[data-part="mine"] li[data-book-id="${ZACH}"]`).exists()).toBe(true)
    w.unmount()
  })
  it('shows one kind only, and the new books first when the child wants to discover', async () => {
    const w = await library({ part: 'neu' })
    expect(w.findAll('.library-part').map((p) => p.attributes('data-part'))).toEqual(['fresh', 'mine'])
    await w.find('[data-kind="coloring"]').trigger('click')
    expect(w.findAll('[data-part="fresh"] li').map((l) => l.attributes('data-book-id'))).toEqual([NOAH])
    w.unmount()
  })
})

describe('the page of a new book', () => {
  it('has a look inside, a sample and the way for parents, but no price', async () => {
    const w = await page(ZACH)
    expect(w.text()).not.toMatch(/€|Kaufen/)
    await w.find('[data-test="lbk-sample"]').trigger('click')
    expect(plays[0]).toContain(pictureVoice(ZACH, 'de', 3)!)
    expect(w.find('[data-test="lbk-sample"]').text()).toBe('Hörprobe anhalten')
    await w.find('[data-test="lbk-sample"]').trigger('click')
    expect(w.find('[data-test="lbk-sample"]').text()).toBe('Hörprobe anhören')
    await w.find('[data-test="lbk-look"]').trigger('click')
    expect(h.push).toHaveBeenLastCalledWith({ name: 'app-book-preview', params: { bookId: ZACH } })
    expect(useLookedInside().ids.value).toEqual([ZACH])
    await w.find('[data-test="lbk-parents"]').trigger('click')
    expect(h.push).toHaveBeenLastCalledWith({ name: 'app-buy-books', query: { book: ZACH } })
    w.unmount()
  })
  it('opens a book that is mine and says so when a book is not there', async () => {
    const mine = await page(FREE)
    expect(mine.find('[data-test="lbk-look"]').exists()).toBe(false)
    await mine.find('[data-test="lbk-open"]').trigger('click')
    expect(h.push).toHaveBeenLastCalledWith(openRoute({ id: FREE, kind: 'coloring' }))
    mine.unmount()
    const none = await page('gibt-es-nicht')
    expect(none.text()).toContain('Dieses Buch ist gerade nicht da.')
    none.unmount()
  })
})

describe('the page for parents', () => {
  it('shows nothing before the gate and goes back when it is not passed', async () => {
    let answer: (v: boolean) => void = () => {}
    h.gate.mockImplementation(() => new Promise<boolean>((r) => (answer = r)))
    const w = await buyPage({ book: ZACH })
    expect(w.text()).not.toMatch(/€|Kaufen|Bücher kaufen/)
    answer(false)
    await flushPromises()
    expect(w.text()).not.toMatch(/€/)
    expect(h.back.mock.calls.length + h.push.mock.calls.length + h.replace.mock.calls.length).toBe(1)
    w.unmount()
  })
  it('sells the asked book on top with one question only, then opens it', async () => {
    const w = await buyPage({ book: ZACH })
    expect(w.find('[data-test="buy-first"]').text()).toBe('Kaufen · 2,99 €')
    expect(w.findAll('.buy-item').map((l) => l.attributes('data-book-id'))).not.toContain(ZACH)
    await w.find('[data-test="buy-first"]').trigger('click')
    await vi.waitFor(() => expect(w.text()).toContain('Das Buch steht jetzt in Lambys Bibliothek.'), 4000)
    expect(h.gate).toHaveBeenCalledTimes(1)
    // the book takes the place of the page: closing it never leads the child back to the prices
    await w.find('[data-test="buy-open"]').trigger('click')
    expect(h.replace).toHaveBeenLastCalledWith({ name: 'app-book-read', params: { bookId: ZACH } })
    expect(h.push).not.toHaveBeenCalled()
    w.unmount()
  })
  it('puts a bought coloring book onto the shelf of the painting program, and it keeps its place on the page', async () => {
    const { default: useColoringShelf } = await import('@/use/useColoringShelf')
    const w = await buyPage()
    const item = () => w.find(`.buy-item[data-book-id="${NOAH}"]`)
    expect(item().text()).toContain('1,99 €')
    await item().find('.lk-btn').trigger('click')
    await vi.waitFor(() => expect(item().text()).toContain('Das Buch steht jetzt in Lambys Bibliothek.'), 4000)
    expect(useColoringShelf().has(NOAH)).toBe(true)
    expect(w.findAll(`[data-book-id="${NOAH}"]`)).toHaveLength(1)
    w.unmount()
  })
  it('leads to the printed books without asking again, and never starts two purchases at once', async () => {
    const w = await buyPage({ book: ZACH })
    await w.find('[data-test="buy-printed"]').trigger('click')
    expect(h.external).toHaveBeenLastCalledWith(storeBooks[0]!.url, true)
    await w.find('[data-test="buy-all-printed"]').trigger('click')
    expect(h.external).toHaveBeenLastCalledWith('https://lambking.store/#buecher', true)
    usePurchases().status.value = 'purchasing'
    await nextTick()
    expect(w.findAll('.buy-item .lk-btn').every((b) => b.attributes('disabled') !== undefined)).toBe(true)
    usePurchases().status.value = 'idle'
    w.unmount()
  })
  it('a book opened from the overview for parents has the library behind it, one opened from itself goes a step back', async () => {
    setTestBook(ZACH, true)
    window.history.replaceState({ back: '/app-parents' }, '')
    let w = await buyPage({ book: ZACH })
    await w.find('[data-test="buy-open"]').trigger('click')
    // the overview itself is left first, so that no "back" of the child ever reaches it
    expect(h.back).toHaveBeenCalledTimes(1)
    await vi.waitFor(() => expect(h.push).toHaveBeenLastCalledWith({ name: 'app-book-read', params: { bookId: ZACH } }))
    expect(h.replace.mock.calls).toEqual([[{ name: 'app-library' }]])
    w.unmount()
    // from the look inside: the whole book takes its place
    vi.clearAllMocks()
    window.history.replaceState({ back: `/app-book-preview/${ZACH}` }, '')
    w = await buyPage({ book: ZACH })
    await w.find('[data-test="buy-open"]').trigger('click')
    expect(h.back).toHaveBeenCalledTimes(1)
    await vi.waitFor(() => expect(h.replace).toHaveBeenLastCalledWith({ name: 'app-book-read', params: { bookId: ZACH } }))
    expect(h.push).not.toHaveBeenCalled()
    w.unmount()
    // from the locked coloring book or its picture: just back
    setTestBook(NOAH, true)
    for (const back of [`/app-coloring-book/${NOAH}?from=read`, `/app-coloring?book=${NOAH}&p=3`]) {
      vi.clearAllMocks()
      window.history.replaceState({ back }, '')
      w = await buyPage({ book: NOAH })
      await w.find('[data-test="buy-open"]').trigger('click')
      await new Promise((r) => setTimeout(r, 5))
      expect(h.back, back).toHaveBeenCalledTimes(1)
      expect(h.push.mock.calls.length + h.replace.mock.calls.length, back).toBe(0)
      w.unmount()
    }
    window.history.replaceState(null, '')
  })
  it('closes the question when the page is left with the button of the phone, and goes nowhere afterwards', async () => {
    let answer: (v: boolean) => void = () => {}
    h.gate.mockImplementation(() => new Promise<boolean>((r) => (answer = r)))
    const w = await buyPage()
    w.unmount()
    expect(h.cancel).toHaveBeenCalledTimes(1)
    answer(false)
    await flushPromises()
    expect(h.back.mock.calls.length + h.push.mock.calls.length + h.replace.mock.calls.length).toBe(0)
  })
  it('says what became of a purchase only while the book is not there, and a failed restore is no failed purchase', async () => {
    const w = await buyPage({ book: ZACH })
    await w.find('[data-test="buy-first"]').trigger('click')
    await vi.waitFor(() => expect(w.text()).toContain('Das Buch steht jetzt'), 4000)
    usePurchases().status.value = 'pending'
    await nextTick()
    expect(w.text()).not.toContain('wartet noch auf Freigabe')
    w.unmount()
    const again = await buyPage()
    usePurchases().status.value = 'failed'
    await nextTick()
    expect(again.text()).not.toContain('Der Kauf hat nicht geklappt')
    expect(again.find('.buy-end .buy-message').exists()).toBe(true)
    usePurchases().status.value = 'idle'
    again.unmount()
  })
})

describe('the list of the server and the language', () => {
  const keep = { ...h.state }
  afterEach(() => {
    Object.assign(h.state, keep, { all: h.state.all ?? keep.all })
    i18n.global.locale.value = 'de'
  })
  it('never says "these are all yours" while the list is loading or could not be loaded', async () => {
    const all = h.state.all
    Object.assign(h.state, { all: null, listReady: false })
    const w = await library({ kind: 'coloring' })
    expect(w.text()).not.toMatch(/gehören dir schon alle|noch kein Buch/)
    w.unmount()
    Object.assign(h.state, { all: null, listReady: true, listFailed: true })
    const lost = await library({ kind: 'coloring' })
    expect(lost.text()).not.toMatch(/gehören dir schon alle|noch kein Buch/)
    h.load.mockClear()
    await lost.find('[data-test="book-list-retry"]').trigger('click')
    expect(h.load).toHaveBeenCalledTimes(1)
    lost.unmount()
    h.state.all = all
  })
  it('keeps the chosen kind for the way back', async () => {
    const w = await library()
    await w.find('[data-kind="coloring"]').trigger('click')
    w.unmount()
    const again = await library()
    expect(again.find('[data-kind="coloring"]').attributes('aria-checked')).toBe('true')
    again.unmount()
    window.history.replaceState(null, '')
  })
  it('in English a bought German coloring book stays, and one from the paint shelf can still be bought', async () => {
    i18n.global.locale.value = 'en'
    let w = await library()
    expect(w.find(`li[data-book-id="${NOAH}"]`).exists()).toBe(false)
    setTestBook(NOAH, true)
    await nextTick()
    expect(w.find(`[data-part="mine"] li[data-book-id="${NOAH}"]`).exists()).toBe(true)
    w.unmount()
    setTestBook(NOAH, false)
    w = await buyPage({ book: NOAH })
    expect(w.find('[data-test="buy-asked"]').text()).toContain('Noah')
    w.unmount()
  })
})
