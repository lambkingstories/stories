// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const burst = vi.fn()
vi.mock('canvas-confetti', () => ({ default: (...a: unknown[]) => burst(...a) }))

import FamilyPodium from '@/components/molecules/family/FamilyPodium.vue'

const opts = { global: { plugins: [createI18n({ legacy: false, locale: 'de', missingWarn: false, fallbackWarn: false, messages: { de: {} } })] } }
const rows = [1, 2, 3, 4].map((n) => ({ rank: n, name: 'Kind ' + n, score: String(5 - n), index: n - 1 }))

/** The winner page of the family games: cups in gold, silver and bronze, and confetti (Anton 11.12.2026). */
describe('winner page', () => {
  beforeEach(() => {
    burst.mockClear()
    vi.useFakeTimers()
    // (a browser can draw; the test environment cannot by itself)
    vi.stubGlobal('CanvasRenderingContext2D', class {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('gives the first three their cup, the fourth stands in a row below', () => {
    const w = mount(FamilyPodium, { ...opts, props: { headline: 'Gewonnen', rows, winnerIndex: 0 } })
    const cups = w.findAll('.fam-pod-col').map((c) => c.find('.fam-pod-cup').attributes('src')!)
    // on the stage: second, first, third
    expect(cups.map((c) => c.split('/').pop())).toEqual(['pokal-silber.webp', 'pokal-gold.webp', 'pokal-bronze.webp'])
    expect(w.findAll('.fam-pod-rest .fam-pod-cup')).toHaveLength(0)
    w.unmount()
  })

  it('lets confetti fly for a few seconds, above everything', async () => {
    const w = mount(FamilyPodium, { ...opts, props: { headline: 'Gewonnen', rows, winnerIndex: 0 } })
    await vi.advanceTimersByTimeAsync(5000)
    expect(burst.mock.calls.length).toBeGreaterThan(8)
    expect(burst.mock.calls.every((c) => (c[0] as { zIndex: number }).zIndex >= 300)).toBe(true)
    w.unmount()
  })

  it('throws nothing any more once the page is left', async () => {
    const w = mount(FamilyPodium, { ...opts, props: { headline: 'Gewonnen', rows, winnerIndex: 0 } })
    w.unmount()
    await vi.advanceTimersByTimeAsync(5000)
    expect(burst).not.toHaveBeenCalled()
  })
})
