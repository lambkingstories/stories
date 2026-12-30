/**
 * Lamby Plus is switched off (Anton, 22.12.2026): every function is free and no screen says anything about Plus. Only the coloring books and
 * the digital picture books are sold (one purchase each). `VITE_PREMIUM_TEASER` stays on in the store builds: it means "books are sold".
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'

vi.hoisted(() => {
  vi.stubGlobal('APP_VERSION', 'test')
  vi.stubEnv('VITE_PREMIUM_TEASER', 'true')
  vi.stubEnv('VITE_PLUS', '')
  vi.stubEnv('VITE_PLUS_TEST', '')
})
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, name: 'app-read' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), resolve: (to: { name: string }) => ({ path: '/' + to.name }), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn(), options: { history: { state: {} } } })
}))
vi.mock('@/use/useApiBooks', () => ({ default: () => ({ state: { all: [], listReady: true, listFailed: false, listLoading: false }, loadAllBooks: vi.fn(async () => []) }) }))
vi.mock('@/use/useApiSeries', () => ({ default: () => ({ state: { all: [] }, loadAll: vi.fn(async () => []) }) }))
vi.mock('@/use/useVoices', () => ({ listVoices: vi.fn(async () => []), getVoiceBlob: vi.fn(async () => null) }))
// the device database of the language setting does not exist in jsdom
vi.mock('@/use/useUserDb', () => ({ default: () => ({ storeUser: vi.fn() }) }))

import usePremium, { PLUS_UI, hasBook, hasFeature, setOwnedBooks, setSubscribed, showUpsell } from '@/use/usePremium'
import { allowedPages } from '@/use/useBookAccess'
import { isJourneyPlusLocked, isStagePlusLocked } from '@/utils/adventureAccess'
import { journeys } from '@/data/adventures'
import { bookProductId } from '@/data/plusProducts'
import PlusBadge from '@/components/atoms/PlusBadge.vue'
import OwnBadge from '@/components/atoms/OwnBadge.vue'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: withGameTexts(messages as never) as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body }

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  setOwnedBooks([])
  setSubscribed(false)
  usePremium().closeUpsell()
  document.body.innerHTML = ''
})

describe('Lamby Plus switched off', () => {
  it('leaves every function free and no adventure behind Plus', () => {
    expect(PLUS_UI).toBe(false)
    for (const f of ['readAloud', 'colors', 'glitter', 'adventure', 'family'] as const) expect(hasFeature(f), f).toBe(true)
    for (const j of journeys) {
      expect(isJourneyPlusLocked(j.id), j.id).toBe(false)
      expect(isStagePlusLocked(j.id, j.stages.length - 1), j.id).toBe(false)
    }
  })

  it('still sells the coloring books: one picture free (three of the trial book), the book when bought (and for a subscription from before)', () => {
    const id = 'ba-12-david-und-goliath-mutig-mit-gott'
    expect(allowedPages(id, 'coloring', 30)).toBe(1)
    expect(allowedPages('ba-02-gott-erschafft-die-welt', 'coloring', 30)).toBe(3)
    setOwnedBooks([bookProductId(id)])
    expect(allowedPages(id, 'coloring', 30)).toBe(30)
    setOwnedBooks([])
    expect(hasBook(id)).toBe(false)
    setSubscribed(true)
    expect(hasBook(id)).toBe(true)
  })

  it('opens the lock window only for a book', () => {
    showUpsell('adventure')
    showUpsell('family')
    expect(usePremium().isOpen.value).toBe(false)
    showUpsell('book', { bookId: 'ba-12-david-und-goliath-mutig-mit-gott', kind: 'coloring', title: 'David', freePages: 1, totalPages: 30 })
    expect(usePremium().isOpen.value).toBe(true)
  })

  it('shows no Plus sign; a book the family does not have says "Reinschauen" (Anton 29.12.2026)', () => {
    expect(mount(PlusBadge, opts).find('.plus-badge').exists()).toBe(false)
    const locked = mount(OwnBadge, { props: { state: 'locked' }, ...opts })
    expect(locked.find('.plus-badge').exists()).toBe(false)
    expect(locked.text()).toBe('Reinschauen')
  })

  it('shows a lock, not a Plus sign, on a locked picture of the open coloring book', async () => {
    const { default: Spread } = await import('@/components/molecules/ColoringSpread.vue')
    const pages = [1, 2].map((n) => ({ n, url: `p/${n}.webp`, title: `Bild ${n}`, reference: '', text: `Text ${n}` }))
    const w = mount(Spread, { props: { pages, index: 1, lineOf: (p: { url: string }) => p.url, layerOf: () => '', isLocked: (i: number) => i === 1, prepare: async () => {} }, ...opts })
    await flushPromises()
    expect(w.find('.sp-lock .sp-lock-img').exists()).toBe(true)
    expect(w.find('.plus-badge').exists()).toBe(false)
    w.unmount()
  })

  it.each([
    ['AppReadView', () => import('@/views/app/AppReadView.vue')],
    ['AppLibraryView', () => import('@/views/app/AppLibraryView.vue')],
    ['AppBuyBooksView', () => import('@/views/app/AppBuyBooksView.vue')],
    ['AppGoodNightView', () => import('@/views/app/AppGoodNightView.vue')],
    ['AppProfileView', () => import('@/views/app/AppProfileView.vue')],
    ['AppFamilyGamesView', () => import('@/views/app/AppFamilyGamesView.vue')],
    ['AppGameRoomView', () => import('@/views/app/AppGameRoomView.vue')],
    ['AppHomeView', () => import('@/views/app/AppHomeView.vue')],
    ['AppColoringBooksView', () => import('@/views/app/AppColoringBooksView.vue')],
    ['AppAdventureHomeView', () => import('@/views/app/AppAdventureHomeView.vue')]
  ])('says nothing about Plus on %s', async (_name, load) => {
    const { default: View } = await load()
    const w = mount(View, opts)
    await flushPromises()
    expect(document.body.textContent).not.toMatch(/Plus/)
    expect(w.find('.plus-badge').exists()).toBe(false)
    w.unmount()
  })

  it('has a features page without Plus: everything free, the coloring books to buy', async () => {
    const { default: View } = await import('@/views/app/AppFeaturesView.vue')
    const w = mount(View, opts)
    await flushPromises()
    const all: string[] = []
    for (const chip of w.findAll('.feat-chip')) {
      await chip.trigger('click')
      all.push(w.text())
    }
    expect(all.length).toBeGreaterThan(8)
    expect(all.join(' ')).not.toMatch(/Plus/)
    expect(all.join(' ')).toContain('Jedes Malbuch kauft man einmal und einzeln')
    w.unmount()
  })

  it('has a parents window with "restore purchases" instead of Plus', async () => {
    const { default: Sheet } = await import('@/components/molecules/ParentSheet.vue')
    const w = mount(Sheet, { props: { open: true }, ...opts })
    await flushPromises()
    expect(document.body.querySelector('[data-test="parent-restore"]')).toBeTruthy()
    expect(document.body.textContent).toContain('Käufe wiederherstellen')
    expect(document.body.textContent).not.toMatch(/Plus/)
    w.unmount()
  })

  it('leads the parents to their page from the lock window, without a price and without a word about Plus', async () => {
    const { default: Sheet } = await import('@/components/molecules/PremiumSheet.vue')
    const w = mount(Sheet, opts)
    showUpsell('book', { bookId: 'ba-12-david-und-goliath-mutig-mit-gott', kind: 'coloring', title: 'David', freePages: 1, totalPages: 30 })
    await flushPromises()
    expect(document.body.textContent).toContain('Für Eltern')
    expect(document.body.querySelector('[data-test="sheet-parents"]')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/€/)
    expect(document.body.textContent).not.toMatch(/Plus/)
    w.unmount()
  })
})
