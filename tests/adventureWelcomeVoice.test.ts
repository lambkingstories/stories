/**
 * The welcome of the adventures speaks after the change of the page: spoken at once, the Lamby that follows the child cuts it off (found 22.12.2026).
 */
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import AdventureWelcome from '@/components/molecules/AdventureWelcome.vue'

const said = vi.hoisted(() => vi.fn())
vi.mock('@/use/useLambiVoice', () => ({ childAsksLambi: vi.fn(), hushLambi: vi.fn(), soundIsOn: () => true, speakLambi: said, turnSoundOn: vi.fn() }))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const side = { title: 'Adam und Eva', begun: false }

beforeEach(() => {
  vi.useFakeTimers()
  said.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('the welcome of the adventures', () => {
  it('speaks a moment after it is there, once', async () => {
    const w = mount(AdventureWelcome, { global: { plugins: [i18n] }, props: { old: side, fresh: side }, attachTo: document.body })
    expect(said).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(450)
    expect(said).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('says nothing when it is closed before that', async () => {
    const w = mount(AdventureWelcome, { global: { plugins: [i18n] }, props: { old: side, fresh: side }, attachTo: document.body })
    w.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(said).not.toHaveBeenCalled()
  })
})
