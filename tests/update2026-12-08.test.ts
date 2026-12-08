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
    // (these tests use the painted picture)
    localStorage.setItem('lk-puzzle-v1', JSON.stringify({ source: 'painted' }))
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

  it('has four sizes, from small to very large', async () => {
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await flushPromises()
    expect(w.findAll('[role="radiogroup"] button').map((b) => b.text())).toEqual(['Klein', 'Mittel', 'Groß', 'Sehr groß'])
    await w.get('[data-test="puzzle-level-huge"]').trigger('click')
    await w.get('[data-test="puzzle-picture"]').trigger('click')
    await flushPromises()
    // a picture of 600 x 400: eight columns, six rows
    expect(w.findAll('[data-test="puzzle-tray-piece"]')).toHaveLength(48)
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
    // whole, it still looks like a puzzle: every piece stays, with its cut and a light edge
    expect(w.findAll('[data-test="puzzle-board-piece"]')).toHaveLength(6)
    expect(w.findAll('[data-test="puzzle-board-piece"] .pz-shine')).toHaveLength(6)
    // Lamby never lays the last piece
    expect(vm.bits.filter((b) => b.by === 'lamby').length).toBeLessThan(6)
    w.unmount()
    vi.useRealTimers()
  })

  type Bit = { piece: { cx: number; cy: number; col: number; row: number }; where: string; by: string; x: number; y: number; turn: number; g: number }
  type Vm = { bits: Bit[]; drop: (b: Bit, slot: number, members?: Bit[]) => void; turn: (b: Bit) => void; detach: (b: Bit) => void; askLamby: () => void }
  async function begin(level: 'easy' | 'mid') {
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await vi.runAllTimersAsync()
    await w.get(`[data-test="puzzle-level-${level}"]`).trigger('click')
    await w.get('[data-test="puzzle-picture"]').trigger('click')
    await vi.runAllTimersAsync()
    return { w, vm: w.vm as unknown as Vm }
  }

  it('pulls two neighbours together that lie side by side, turns them as one, and lets one come off again', async () => {
    vi.useFakeTimers()
    localStorage.setItem('lk-puzzle-v1', JSON.stringify({ lamby: false, source: 'painted' }))
    const { w, vm } = await begin('mid')
    const [a, b] = [vm.bits[0]!, vm.bits[1]!]
    const step = b.piece.cx - a.piece.cx
    Object.assign(a, { where: 'loose', turn: 0, x: 200, y: 200 })
    Object.assign(b, { where: 'loose', turn: 0, x: 200 + step + 12, y: 207 })
    vm.drop(b, 0, [b])
    expect(b.g).toBe(a.g)
    expect([b.x - a.x, b.y - a.y]).toEqual([step, 0])
    vm.turn(a)
    await vi.runAllTimersAsync()
    expect([a.turn, b.turn]).toEqual([90, 90])
    expect([Math.round(b.x - a.x), Math.round(b.y - a.y)]).toEqual([0, step])
    vm.detach(b)
    expect(b.g).not.toBe(a.g)
    expect(a.where).toBe('loose')
    w.unmount()
    vi.useRealTimers()
  })

  it('puts a whole group at its place when one of it is laid right, and pieces turned differently do not hold', async () => {
    vi.useFakeTimers()
    localStorage.setItem('lk-puzzle-v1', JSON.stringify({ lamby: false, source: 'painted' }))
    const { w, vm } = await begin('mid')
    const [a, b] = [vm.bits[0]!, vm.bits[1]!]
    const step = b.piece.cx - a.piece.cx
    Object.assign(a, { where: 'loose', turn: 0, x: 200, y: 200 })
    Object.assign(b, { where: 'loose', turn: 90, x: 200 + step, y: 200 })
    vm.drop(b, 0, [b])
    expect(b.g).not.toBe(a.g)
    Object.assign(b, { turn: 0, x: 200 + step, y: 200 })
    vm.drop(b, 0, [b])
    expect(b.g).toBe(a.g)
    const dx = a.piece.cx - a.x
    const dy = a.piece.cy - a.y
    for (const o of [a, b]) Object.assign(o, { x: o.x + dx, y: o.y + dy })
    vm.drop(a, 0, [a, b])
    expect([a.where, b.where]).toEqual(['placed', 'placed'])
    w.unmount()
    vi.useRealTimers()
  })

  it('lights a piece up at its place without spinning it back, and shows all pieces at once to take one out', async () => {
    vi.useFakeTimers()
    localStorage.setItem('lk-puzzle-v1', JSON.stringify({ lamby: false, source: 'painted' }))
    const { w, vm } = await begin('mid')
    const a = vm.bits[0]!
    Object.assign(a, { where: 'loose', turn: 720, x: a.piece.cx, y: a.piece.cy })
    vm.drop(a, 0, [a])
    await w.vm.$nextTick()
    expect(a.where).toBe('placed')
    expect(a.turn).toBe(720)
    expect(w.findAll('[data-test="puzzle-glow"]')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.findAll('[data-test="puzzle-glow"]')).toHaveLength(0)
    // (a finger takes it out of the row when it lifts it; here it was moved by hand)
    const row = w.vm as unknown as { tray: number[] }
    row.tray = row.tray.filter((id) => id !== 0)
    await w.get('[data-test="puzzle-all"]').trigger('click')
    expect(w.findAll('[data-test="puzzle-heap-piece"]')).toHaveLength(11)
    await w.get('[data-test="puzzle-heap-piece"]').trigger('keydown.enter')
    expect(w.find('[data-test="puzzle-heap"]').exists()).toBe(false)
    expect(vm.bits.filter((b) => b.where === 'loose')).toHaveLength(1)
    await w.get('[data-test="puzzle-all"]').trigger('click')
    await w.get('[data-test="puzzle-all"]').trigger('click')
    expect(w.find('[data-test="puzzle-heap"]').exists()).toBe(false)
    w.unmount()
    vi.useRealTimers()
  })

  it('lets Lamby find and lay a piece when she is tapped, also when she does not join in by herself', async () => {
    vi.useFakeTimers()
    localStorage.setItem('lk-puzzle-v1', JSON.stringify({ lamby: false, source: 'painted' }))
    const { w, vm } = await begin('easy')
    await w.get('[data-test="puzzle-mate"]').trigger('click')
    // her words stand beside her (heard when the sound is on)
    expect(w.get('[data-test="puzzle-say"]').text()).toBe('Ich bin dran!')
    await vi.runAllTimersAsync()
    expect(vm.bits.filter((x) => x.where === 'placed' && x.by === 'lamby')).toHaveLength(1)
    expect(w.find('[data-test="lambi-sound"]').exists()).toBe(true)
    for (let i = 0; i < 8; i++) {
      vm.askLamby()
      await vi.runAllTimersAsync()
    }
    // the last piece stays for the child
    expect(vm.bits.filter((x) => x.where !== 'placed')).toHaveLength(1)
    w.unmount()
    vi.useRealTimers()
  })

  it('offers the pictures of the adventures the child may open, and further painted pictures of the app', async () => {
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const { journeys } = await import('@/data/adventures')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await flushPromises()
    const chips = w.findAll('[role="tablist"] button').map((b) => b.text())
    expect(chips).toEqual(['Abenteuer', 'Geschichten', 'Bücher', 'Karten', 'Gemalt'])
    await w.get('[data-test="puzzle-source-adventures"]').trigger('click')
    // by the times of the Bible; "meet Jesus" stands with Jesus
    const heads = w.findAll('[data-test="puzzle-section"]').map((h) => h.text())
    expect(heads).toContain('Die Erzväter')
    expect(heads.at(-1)).toBe('Jesus')
    expect(w.findAll('[data-test="puzzle-book"]').at(-1)!.text()).toBe('Jesus kennenlernen')
    await w.get('[data-test="puzzle-book"]').trigger('click')
    await flushPromises()
    const shown = w.findAll('[data-test="puzzle-picture"] img').map((i) => i.attributes('src')!)
    const first = journeys[0]!.stages.map((s) => s.image).filter(Boolean)
    expect(shown.length).toBeGreaterThanOrEqual(new Set(first).size)
    expect(shown.every((s) => s.includes('images/abenteuer/'))).toBe(true)
    expect(w.get('[data-test="puzzle-picture"]').text()).toBe(journeys[0]!.stages[0]!.title)
    // the books: by their kind, the coloring sheets of the app last
    await w.get('[data-test="puzzle-source-books"]').trigger('click')
    expect(w.findAll('[data-test="puzzle-section"]')[0]!.text()).toBe('Bilderbücher')
    expect(w.findAll('[data-test="puzzle-book"]').at(-1)!.text()).toBe('Ausmalblätter')
    await w.findAll('[data-test="puzzle-book"]').at(-1)!.trigger('click')
    await flushPromises()
    await w.get('[data-test="puzzle-picture"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="puzzle-play"]').exists()).toBe(true)
    w.unmount()
  })

  it('shows the pages of the books (not their covers), and the bought ones only when there is one', async () => {
    const { default: View } = await import('@/views/app/AppFamilyPuzzleView.vue')
    const { setOwnedBooks } = await import('@/use/usePremium')
    const { bookProductId } = await import('@/data/plusProducts')
    const { storeBooks } = await import('@/data/storeBooks')
    const w = mount(View, { global: { plugins: [i18n()], stubs }, attachTo: document.body })
    await flushPromises()
    expect(w.find('[data-test="puzzle-source-mine"]').exists()).toBe(false)
    await w.get('[data-test="puzzle-source-books"]').trigger('click')
    const withLook = storeBooks.filter((b) => b.preview?.pages.length)
    expect(w.findAll('[data-test="puzzle-book"]').length).toBeGreaterThanOrEqual(withLook.length)
    await w.findAll('[data-test="puzzle-book"]')[0]!.trigger('click')
    await flushPromises()
    const shown = w.findAll('[data-test="puzzle-picture"] img').map((i) => i.attributes('src'))
    expect(shown).toHaveLength(withLook[0]!.preview!.pages.length)
    expect(shown.some((s) => s!.endsWith(withLook[0]!.cover))).toBe(false)
    const bought = storeBooks.find((b) => b.digital)!
    setOwnedBooks([bookProductId(bought.id)])
    await flushPromises()
    await w.get('[data-test="puzzle-source-mine"]').trigger('click')
    await w.get('[data-test="puzzle-book"]').trigger('click')
    await flushPromises()
    expect(w.findAll('[data-test="puzzle-picture"]')).toHaveLength(bought.digital!.pages.length)
    setOwnedBooks([])
    w.unmount()
  })
})
