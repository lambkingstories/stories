/**
 * Anton 8.12.2026: "Ich" is not in the tab bar any more (the picture of the child at the top right leads there), the statistics of the family
 * games can be set back, and the puzzle of the child's own pictures.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import app from '../src/i18n/app'

vi.mock('@/use/useSfx', () => ({ default: () => ({ play: vi.fn() }) }))
vi.mock('canvas-confetti', () => ({ default: vi.fn() }))
const push = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, name: 'app-family-puzzle' }),
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn(), currentRoute: { value: { name: 'app-family-puzzle' } }, options: { history: { state: {} } } })
}))
vi.mock('@/use/useArtworks', () => ({
  listArtworks: async () => [
    { id: 'blank:1', title: 'Mein Bild', kind: 'blank', sourceUrl: '', sourceType: '', page: 1, width: 600, height: 400, thumb: 'data:image/jpeg;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', updatedAt: 1 }
  ]
}))

const i18n = () => createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: app as never, missingWarn: false, fallbackWarn: false })
const stubs = { LkPageHead: { template: '<div class="head"><slot /></div>' }, AppHeader: true, LkCompanion: true }

describe('"Ich" left the tab bar', () => {
  it('has five tabs, and the page "Me" lights none of them', async () => {
    const { default: useAppNav, routeToNav } = await import('@/use/useAppNav')
    let items: { id: string }[] = []
    const Probe = {
      setup() {
        items = useAppNav(((k: string) => k) as never).navItems.value
        return () => null
      }
    }
    mount(Probe)
    expect(items.map((i) => i.id)).toEqual(['home', 'series', 'abenteuer', 'malen', 'spielen'])
    expect(routeToNav('app-profile')).toBe('profile')
  })

  it('finds the button of "Me" in the header for Lamby, and the five others in the bar', async () => {
    const { tabButton } = await import('@/utils/tabButton')
    document.body.innerHTML =
      '<header class="app-head"><button class="me-btn"></button></header><nav class="z-bottom-nav">' +
      ['a', 'b', 'c', 'd', 'e'].map((n) => `<button class="z-nav-btn" id="${n}"></button>`).join('') +
      '</nav>'
    expect(tabButton('ich')!.className).toBe('me-btn')
    expect(tabButton('start')!.id).toBe('a')
    expect(tabButton('spielen')!.id).toBe('e')
    expect(tabButton('nix')).toBeUndefined()
    document.body.innerHTML = ''
  })
})

describe('the statistics can be set back', () => {
  beforeEach(() => localStorage.clear())

  it('asks first, and "no" keeps every win', async () => {
    const { default: useGameWins } = await import('@/use/useGameWins')
    const { default: Card } = await import('@/components/molecules/GameWinsCard.vue')
    useGameWins().reset()
    useGameWins().record('memory', ['Mia'])
    useGameWins().record('quiz', ['Lamby'])
    const w = mount(Card, { global: { plugins: [i18n()] } })
    expect(w.find('[data-test="wins-memory"]').exists()).toBe(true)
    await w.get('[data-test="wins-reset"]').trigger('click')
    expect(w.text()).toContain('Alle Siege löschen')
    await w.get('[data-test="wins-reset-no"]').trigger('click')
    expect(w.find('[data-test="wins-memory"]').exists()).toBe(true)
    expect(w.find('[data-test="wins-reset"]').exists()).toBe(true)
    // "yes": nothing is left, also not in the memory of the phone, and the button is gone
    await w.get('[data-test="wins-reset"]').trigger('click')
    await w.get('[data-test="wins-reset-yes"]').trigger('click')
    expect(w.find('[data-test="wins-memory"]').exists()).toBe(false)
    expect(w.find('[data-test="wins-empty"]').exists()).toBe(true)
    expect(w.find('[data-test="wins-reset"]').exists()).toBe(false)
    expect(localStorage.getItem('lk-game-wins-v1')).toBeNull()
    expect(useGameWins().rows.value).toEqual([])
  })
})

describe('the puzzle', () => {
  beforeEach(() => {
    localStorage.clear()
    // a picture "loads" at once with a size
    vi.stubGlobal(
      'Image',
      class {
        naturalWidth = 600
        naturalHeight = 400
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(_v: string) {
          queueMicrotask(() => this.onload?.())
        }
      }
    )
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  })

  it('offers the painted pictures, cuts the chosen one into the pieces of the level and lays them in the row', async () => {
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await flushPromises()
    expect(w.findAll('[data-test="puzzle-picture"]')).toHaveLength(1)
    await w.get('[data-test="puzzle-level-mid"]').trigger('click')
    await w.get('[data-test="puzzle-picture"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="puzzle-play"]').exists()).toBe(true)
    expect(w.findAll('[data-test="puzzle-tray-piece"]')).toHaveLength(12)
    expect(w.get('[data-test="puzzle-progress"]').text()).toBe('0 von 12')
    // every piece is the picture itself, cut by its outline
    const first = w.get('[data-test="puzzle-tray-piece"]')
    expect(first.get('image').attributes('href')).toContain('data:image/jpeg')
    expect(first.get('path').attributes('d')).toMatch(/^M.*Z$/)
    w.unmount()
  })

  it('counts the pieces that lie at their place, lets Lamby lay one after the child, and ends when all are there', async () => {
    vi.useFakeTimers()
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await vi.runAllTimersAsync()
    await w.get('[data-test="puzzle-level-easy"]').trigger('click')
    await w.get('[data-test="puzzle-picture"]').trigger('click')
    await vi.runAllTimersAsync()
    const vm = w.vm as unknown as { bits: { where: string; by: string }[]; place: (b: unknown, by: string) => void; done: boolean }
    expect(vm.bits).toHaveLength(6)
    vm.place(vm.bits[0], 'me')
    await vi.runAllTimersAsync()
    // the child laid one, Lamby laid one
    expect(vm.bits.filter((b) => b.where === 'placed')).toHaveLength(2)
    expect(vm.bits.filter((b) => b.by === 'lamby')).toHaveLength(1)
    expect(w.get('[data-test="puzzle-progress"]').text()).toBe('2 von 6')
    for (const b of vm.bits) if (b.where !== 'placed') vm.place(b, 'me')
    await vi.runAllTimersAsync()
    expect(vm.done).toBe(true)
    expect(w.find('[data-test="puzzle-done"]').exists()).toBe(true)
    // Lamby never lays the last piece
    expect(vm.bits.filter((b) => b.by === 'lamby').length).toBeLessThan(6)
    w.unmount()
    vi.useRealTimers()
  })
})
