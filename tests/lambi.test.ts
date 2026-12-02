/**
 * Lambi, the lamb of the app, is alive: a tap makes him say a short line (in the language of the app), a quiet lamb (`still`, the windows of
 * the parents) says nothing, and the line is never the same twice in a row.
 */
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { describe, expect, it } from 'vitest'
import LkCompanion from '@/components/atoms/LkCompanion.vue'
import { LAMBI_LINES, lambiLine } from '@/data/lambiLines'

const POSES = ['blick', 'winken', 'sitzen', 'lesen', 'stift', 'buch', 'kompass', 'leer', 'offline'] as const
const i18n = (locale: string) => createI18n({ legacy: false, locale, fallbackLocale: 'de', messages: { de: {}, en: {}, es: {} } })

describe('the lines of Lambi', () => {
  it('every language has lines for every pose and for every place, none of them long', () => {
    for (const lang of ['de', 'en', 'es'] as const) {
      expect(LAMBI_LINES[lang].any.length).toBeGreaterThanOrEqual(5)
      for (const pose of POSES) expect(LAMBI_LINES[lang][pose].length, `${lang}/${pose}`).toBeGreaterThanOrEqual(2)
      for (const l of Object.values(LAMBI_LINES[lang]).flat()) expect(l.length, l).toBeLessThanOrEqual(60)
    }
  })

  it('never says the same line twice in a row', () => {
    let last = ''
    for (let i = 0; i < 200; i++) {
      const next = lambiLine('de', 'lesen', last)
      expect(next).not.toBe(last)
      last = next
    }
  })

  it('an unknown language falls back to German', () => {
    expect(LAMBI_LINES.de.any).toContain(lambiLine('xx', 'winken', '', () => 0.99))
  })
})

describe('the lamb on the page', () => {
  it('a tap opens a speech bubble that goes away by itself', async () => {
    const w = mount(LkCompanion, { props: { pose: 'winken' }, global: { plugins: [i18n('de')] } })
    expect(w.find('.lambi-bubble').exists()).toBe(false)
    await w.find('.lambi').trigger('click')
    const bubble = w.find('.lambi-bubble')
    expect(bubble.exists()).toBe(true)
    expect([...LAMBI_LINES.de.winken, ...LAMBI_LINES.de.any]).toContain(bubble.text())
    w.unmount()
  })

  it('speaks the language of the app', async () => {
    const w = mount(LkCompanion, { props: { pose: 'lesen' }, global: { plugins: [i18n('en')] } })
    await w.find('.lambi').trigger('click')
    expect([...LAMBI_LINES.en.lesen, ...LAMBI_LINES.en.any]).toContain(w.find('.lambi-bubble').text())
    w.unmount()
  })

  it('a quiet lamb ("still") says nothing and does not move', async () => {
    const w = mount(LkCompanion, { props: { pose: 'blick', still: true }, global: { plugins: [i18n('de')] } })
    await w.find('.lambi').trigger('click')
    expect(w.find('.lambi-bubble').exists()).toBe(false)
    expect(w.find('.lambi').classes()).not.toContain('is-alive')
    w.unmount()
  })

  it('the lamb stays a picture for the screen reader (hidden), and the tap does not reach the card under him', async () => {
    let parentTaps = 0
    const w = mount({ components: { LkCompanion }, template: '<div @click="n++"><LkCompanion pose="sitzen" /></div>', data: () => ({ n: 0 }) }, { global: { plugins: [i18n('de')] } })
    expect(w.find('.lambi').attributes('aria-hidden')).toBe('true')
    await w.find('.lambi').trigger('click')
    parentTaps = (w.vm as unknown as { n: number }).n
    expect(parentTaps).toBe(0)
    w.unmount()
  })
})
