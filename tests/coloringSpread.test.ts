/**
 * The open coloring book (`ColoringSpread`): the words of the page on the left, the picture on the right; the page slides over (or follows the finger) and then
 * the next page is asked for; upright the words and the picture turn as one page; a tap on the picture goes on to painting.
 */
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import ColoringSpread from '@/components/molecules/ColoringSpread.vue'

vi.hoisted(() => {
  vi.stubEnv('VITE_PREMIUM_TEASER', 'true')
  vi.stubEnv('VITE_PLUS', 'true')
})

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const pages = Array.from({ length: 4 }, (_, i) => ({ n: i + 1, url: `p/${i + 1}.webp`, title: `Bild ${i + 1}`, reference: `1. Mose ${i + 1}`, text: `Text ${i + 1}` }))

function size(w: number, h: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true })
  window.dispatchEvent(new Event('resize'))
}

const open = (index = 0, locked: number[] = []) =>
  mount(ColoringSpread, {
    global: { plugins: [i18n] },
    props: { pages, index, lineOf: (p: (typeof pages)[number]) => p.url, layerOf: () => '', isLocked: (i: number) => locked.includes(i), prepare: async () => {} },
    attachTo: document.body
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => setTimeout(() => cb(0), 0) as unknown as number)
  size(1000, 600)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ColoringSpread', () => {
  it('shows the words on the left and the picture on the right', () => {
    const w = open(1)
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left').text()).toContain('Bild 2')
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left').text()).toContain('1. Mose 2')
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left').text()).toContain('Text 2')
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right img.sp-line').attributes('src')).toBe('p/2.webp')
  })

  it('slides the page over and then asks for the next page', async () => {
    const w = open(0)
    ;(w.vm as unknown as { flip: (i: number) => Promise<void> }).flip(1)
    await vi.advanceTimersByTimeAsync(200)
    expect(w.find('.pt-sheet.is-on').classes()).toContain('is-fwd')
    // the sheet is cut out of the old pages; underneath lie the old and the new ones
    expect(w.find('.pt-sheet.is-on').attributes('data-view')).toBe('0')
    const layers = w.findAll('.pt-layer:not([style*="opacity: 0.01"])')
    expect(layers.map((l) => l.find('.sp-right img.sp-line').attributes('src'))).toEqual(['p/1.webp', 'p/2.webp'])
    expect(w.emitted('go')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('go')).toEqual([[1]])
    expect(w.find('.pt-sheet.is-on').exists()).toBe(false)
  })

  it('turns back with the sheet coming from the left', async () => {
    const w = open(2)
    ;(w.vm as unknown as { flip: (i: number) => Promise<void> }).flip(1)
    await vi.advanceTimersByTimeAsync(200)
    expect(w.find('.pt-sheet.is-on').classes()).toContain('is-back')
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('go')).toEqual([[1]])
  })

  it('follows the finger, and the click at the end of a pull does not start painting', async () => {
    const w = open(0)
    const book = w.find('.sp-book')
    const pointer = async (type: string, x: number) => {
      book.element.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX: x, clientY: 100 }), { isPrimary: true }))
      await w.vm.$nextTick()
    }
    vi.setSystemTime(10_000)
    await pointer('pointerdown', 700)
    await pointer('pointermove', 90)
    expect(w.find('.pt-sheet.is-on').attributes('data-shift')).toBe('-600')
    await vi.advanceTimersByTimeAsync(500)
    await pointer('pointerup', 90)
    await w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right').trigger('click')
    expect(w.emitted('paint')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('go')).toEqual([[1]])
  })

  it('does not turn beyond the first and the last page', async () => {
    const w = open(0)
    const vm = w.vm as unknown as { flip: (i: number) => Promise<void> }
    await vm.flip(-1)
    await vm.flip(9)
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('go')).toBeUndefined()
  })

  it('turns the words and the picture as one page on an upright screen', async () => {
    size(400, 800)
    const w = open(0)
    await w.vm.$nextTick()
    expect(w.find('.sp-book').classes()).toContain('is-stacked')
    ;(w.vm as unknown as { flip: (i: number) => Promise<void> }).flip(1)
    await vi.advanceTimersByTimeAsync(200)
    // one leaf with the words and the picture on it
    expect(w.find('.pt-sheet.is-on').attributes('data-view')).toBe('0')
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left').exists() && w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('go')).toEqual([[1]])
  })

  it('goes on to painting with a tap on the picture', async () => {
    const w = open(0)
    await w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right').trigger('click')
    expect(w.emitted('paint')).toHaveLength(1)
  })

  it('shows none of the words of a locked page (no title, no Bible passage, no text), only veiled bars', () => {
    const w = open(1, [1])
    const left = w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left')
    expect(left.text()).not.toContain('Bild 2')
    expect(left.text()).not.toContain('1. Mose 2')
    expect(left.text()).not.toContain('Text 2')
    expect(left.html()).not.toContain('Text 2')
    expect(left.findAll('.sp-bar').length).toBeGreaterThan(3)
    // the number of the page stays, and an open page still shows its words
    expect(left.text()).toContain('2')
    const open1 = open(0, [1])
    expect(open1.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left').text()).toContain('Text 1')
    expect(open1.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-left .sp-bar').exists()).toBe(false)
  })

  it('lays a bright veil over a locked picture (no grey blur copies)', () => {
    const w = open(1, [1])
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right .sp-veil').exists()).toBe(true)
    expect(w.findAll('.pt-layer:not([style*="opacity: 0.01"]) .sp-right img.sp-line')).toHaveLength(1)
    expect(open(0, [1]).find('.pt-layer:not([style*="opacity: 0.01"]) .sp-right .sp-veil').exists()).toBe(false)
  })

  // (with Lamby Plus switched on; while it is off a locked picture shows a lock, see `plusOff.test.ts`)
  it('marks a locked picture with the Plus sign, not with a lock', () => {
    const w = open(1, [1])
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-lock').exists()).toBe(true)
    expect(w.find('.pt-layer:not([style*="opacity: 0.01"]) .sp-lock').text()).toContain('Plus')
    expect(w.text()).not.toContain('🔒')
  })
})
