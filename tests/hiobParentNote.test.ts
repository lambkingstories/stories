/**
 * The note for parents (`Journey.parentNote`, Hiob, 20.12.2026): a journey that tells of loss carries one calm sentence; the page of the journey (the window of `AppAdventureHomeView`) shows it small under the
 * subtitle, and only when the journey has one. The data of Hiob hold the sentence in German and in English (it does not explain the suffering and gives no lesson).
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { journeys } from '@/data/adventures'
import { hiob } from '@/data/adventures/hiob'
import { setAdventureLanguage } from '@/use/adventureLanguage'
import messages from '@/i18n/app'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, name: 'app-adventure' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn() })
}))
vi.mock('@/use/useSfx', () => ({
  default: () => ({ play: vi.fn(), preload: vi.fn(), stopAll: vi.fn(), lengthOf: () => 0, enabled: { value: true }, setEnabled: vi.fn(), toggle: vi.fn(), playedSince: () => true })
}))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body }
const NOTE = 'Hiob erzählt vom Verlust und von Krankheit, auch vom Tod seiner Kinder; zum gemeinsamen Hören ab 8 Jahren.'

beforeEach(() => localStorage.clear())
afterEach(() => {
  delete (journeys[0] as { parentNote?: string }).parentNote
  setAdventureLanguage('de')
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('the note for parents', () => {
  it('Hiob has it in German and in English; it explains nothing and teaches nothing', () => {
    expect(hiob.parentNote).toBe(NOTE)
    expect(hiob.parentNote!.split(/\s+/).length).toBeLessThanOrEqual(20)
    expect(hiob.parentNote).not.toMatch(/weil|Strafe|Prüfung|warum/i)
    setAdventureLanguage('en')
    expect(hiob.parentNote).toBe('Job tells of loss and illness, and also of the death of his children; best heard together, from age 8.')
  })

  it('no other journey has one; the type allows it only as an option', () => {
    expect(journeys.filter((j) => j.parentNote).map((j) => j.id)).toEqual([])
  })

  it('the window of a journey shows the note small under the subtitle when the journey has one, and nothing when it has none', async () => {
    const { default: Home } = await import('@/views/app/AppAdventureHomeView.vue')
    const first = journeys[0]!
    const open = async (w: ReturnType<typeof mount>) => {
      // a tap on the tile of a journey opens its window
      const tile = w.findAll('.tile').find((x) => x.text().includes(first.title))
      expect(tile, 'the tile of the first journey').toBeTruthy()
      await tile!.trigger('click')
      await flushPromises()
    }
    const without = mount(Home, opts)
    await flushPromises()
    await open(without)
    expect(document.querySelector('.journey-sub')).not.toBeNull() // the window is teleported to the body
    expect(document.querySelector('[data-test="journey-parent-note"]')).toBeNull()
    without.unmount()
    document.body.innerHTML = ''
    ;(first as { parentNote?: string }).parentNote = NOTE
    const w = mount(Home, opts)
    await flushPromises()
    await open(w)
    const note = document.querySelector('[data-test="journey-parent-note"]')
    expect(note).not.toBeNull()
    expect(note!.textContent?.trim()).toBe(NOTE)
    expect(note!.classList.contains('journey-note')).toBe(true)
    // it stands right after the subtitle, before the progress bar
    expect(document.querySelector('.journey-sub')!.nextElementSibling).toBe(note)
    w.unmount()
  })
})
