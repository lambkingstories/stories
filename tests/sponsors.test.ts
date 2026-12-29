/**
 * "Lamby sagt Danke" (Anton 29.12.2026): every sponsor has a logo and a small page; it is thanks and no advertising (no link, no price, no offer), the word "Sponsor" is always
 * there, and how to help is for grown-ups only, with nothing but the e-mail address.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { existsSync } from 'node:fs'
import { createI18n } from 'vue-i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { sponsors } from '@/data/sponsors'

const h = vi.hoisted(() => ({ push: vi.fn(), gate: vi.fn(async () => true), external: vi.fn(), cancel: vi.fn(), params: {} as Record<string, string> }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: h.params, query: {}, name: 'app-sponsors' }),
  useRouter: () => ({ push: h.push, replace: vi.fn(), back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn() })
}))
vi.mock('@/use/useParentalGate', () => ({ requireParent: h.gate, GATE_REQUIRED: true, default: () => ({ cancel: h.cancel }) }))
vi.mock('@/utils/openExternal', () => ({ openExternal: (...a: unknown[]) => h.external(...a) }))
vi.mock('@/components/molecules/AppHeader.vue', () => ({ default: { template: '<header />' } }))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n] } }
beforeEach(() => {
  vi.clearAllMocks()
  h.params = {}
})

describe('the sponsors', () => {
  it('are VERA-BIKE (the main sponsor) and REACH Kids, each with a logo and words in every language', () => {
    expect(sponsors.map((s) => [s.name, !!s.main])).toEqual([['VERA-BIKE', true], ['REACH Kids', false]])
    for (const s of sponsors) {
      expect(existsSync(`public/${s.logo}`), s.logo).toBe(true)
      for (const l of ['de', 'en', 'es'] as const) {
        expect(s.who[l].length + s.thanks[l].length).toBeGreaterThan(60)
        // thanks, no advertising
        expect(s.who[l] + s.thanks[l]).not.toMatch(/€|https?:|www\.|Uhr|Spende|donat/i)
      }
    }
  })
  it('stand on the page with their role, and a tap opens the small page', async () => {
    const { default: View } = await import('@/views/app/AppSponsorsView.vue')
    const w = mount(View, opts)
    expect(w.findAll('.thanks-tile').map((x) => x.text())).toEqual(['VERA-BIKEHauptsponsor', 'REACH KidsSponsor'])
    await w.find('[data-sponsor="reach-kids"]').trigger('click')
    expect(h.push).toHaveBeenCalledWith({ name: 'app-sponsor', params: { sponsorId: 'reach-kids' } })
  })
  it('the way to help comes only after the parental gate, with the e-mail address and no amount', async () => {
    const { default: View } = await import('@/views/app/AppSponsorsView.vue')
    h.gate.mockResolvedValueOnce(false)
    const w = mount(View, opts)
    expect(w.text()).not.toContain('hello@lambking.store')
    await w.find('[data-test="sponsors-help"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="sponsors-help-text"]').exists()).toBe(false)
    await w.find('[data-test="sponsors-help"]').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('hello@lambking.store')
    expect(w.text()).not.toMatch(/€|PayPal|IBAN|Ko-fi/i)
    await w.find('[data-test="sponsors-mail"]').trigger('click')
    expect(h.external).toHaveBeenCalledWith('mailto:hello@lambking.store', true)
  })
  it('closes the question of the gate when the page is left while it is open', async () => {
    const { default: View } = await import('@/views/app/AppSponsorsView.vue')
    h.gate.mockImplementationOnce(() => new Promise<boolean>(() => {}))
    const w = mount(View, opts)
    await w.find('[data-test="sponsors-help"]').trigger('click')
    w.unmount()
    expect(h.cancel).toHaveBeenCalledTimes(1)
    mount(View, opts).unmount()
    expect(h.cancel).toHaveBeenCalledTimes(1)
  })
  it('the small page says who it is and what became possible; an unknown one says so', async () => {
    const { default: View } = await import('@/views/app/AppSponsorView.vue')
    h.params = { sponsorId: 'vera-bike' }
    const w = mount(View, opts)
    for (const s of ['VERA-BIKE', 'Hauptsponsor von Lamby', sponsors[0]!.who.de, sponsors[0]!.thanks.de]) expect(w.text()).toContain(s)
    expect(w.findAll('a')).toHaveLength(0)
    h.params = { sponsorId: 'x' }
    expect(mount(View, opts).text()).toContain('Diese Seite gibt es nicht.')
  })
})
