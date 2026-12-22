/**
 * The free time (Anton, 9.12.2026): until one fixed day (`VITE_FREE_UNTIL`) everything of Lamby Plus is open for everybody. After the day, without the flag
 * (tests, the web) and in the test build (until its own switch is turned on) the locks are there as before. The clock of the phone cannot be turned back
 * below the latest time the app has seen. The store workflows carry the day; a card asks once for a rating, behind the parental gate.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })

// Lamby Plus is switched off in the app for now (`VITE_PLUS`, see usePremium): these tests are about Plus as it works when it is on again.
async function load(env: Record<string, string>) {
  vi.resetModules()
  localStorage.clear()
  for (const [k, v] of Object.entries({ VITE_PLUS: 'true', ...env })) vi.stubEnv(k, v)
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.resetModules()
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('the end of the free time', () => {
  it('is the last moment of the day that is named, and there is none without a day', async () => {
    const { freeUntil } = await import('@/utils/freePeriod')
    const end = freeUntil('2027-02-28')!
    expect(new Date(end).getFullYear()).toBe(2027)
    expect(new Date(end).getMonth()).toBe(1)
    expect(new Date(end).getDate()).toBe(28)
    expect(new Date(end).getHours()).toBe(23)
    expect(freeUntil(undefined)).toBeNull()
    expect(freeUntil('')).toBeNull()
    expect(freeUntil('28.2.2027')).toBeNull()
  })

  it('runs on the last day and is over the day after', async () => {
    const { freePeriodRunning } = await import('@/utils/freePeriod')
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 1, 28, 20, 0, 0))
    expect(freePeriodRunning('2027-02-28')).toBe(true)
    localStorage.clear()
    vi.setSystemTime(new Date(2027, 2, 1, 0, 0, 1))
    expect(freePeriodRunning('2027-02-28')).toBe(false)
  })

  it('does not come back when the clock is turned back', async () => {
    const { freePeriodRunning } = await import('@/utils/freePeriod')
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 2, 5, 12, 0, 0))
    expect(freePeriodRunning('2027-02-28')).toBe(false)
    vi.setSystemTime(new Date(2027, 1, 1, 12, 0, 0))
    expect(freePeriodRunning('2027-02-28')).toBe(false)
  })
})

describe('what the free time opens', () => {
  it('opens all of Plus while it runs, without being a subscription', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_FREE_UNTIL: '2099-01-01' })
    const premium = await import('@/use/usePremium')
    expect(premium.isPlus()).toBe(true)
    expect(premium.hasFeature('adventure')).toBe(true)
    expect(premium.hasFeature('colors')).toBe(true)
    expect(premium.hasBook('any-book')).toBe(true)
    const p = premium.default()
    expect(p.freeOn.value).toBe(true)
    expect(p.plusOn.value).toBe(false)
    expect(p.freeEnd.value?.getFullYear()).toBe(2099)
  })

  it('does not give a bought digital book away', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_FREE_UNTIL: '2099-01-01' })
    const premium = await import('@/use/usePremium')
    expect(premium.ownsBook('any-book')).toBe(false)
  })

  it('locks again after the day, and without a day', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_FREE_UNTIL: '2020-01-01' })
    let premium = await import('@/use/usePremium')
    expect(premium.isPlus()).toBe(false)
    expect(premium.hasFeature('adventure')).toBe(false)
    await load({ VITE_PREMIUM_TEASER: 'true' })
    premium = await import('@/use/usePremium')
    expect(premium.isPlus()).toBe(false)
    expect(premium.hasFeature('adventure')).toBe(false)
  })

  it('has its own switch in the test build: off at first, so that the locks can be seen', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_PLUS_TEST: 'true', VITE_FREE_UNTIL: '2099-01-01' })
    const premium = await import('@/use/usePremium')
    expect(premium.hasFeature('adventure')).toBe(false)
    premium.setTestFree(true)
    expect(premium.hasFeature('adventure')).toBe(true)
    expect(premium.isFreeTime()).toBe(true)
    premium.setTestFree(false)
    expect(premium.hasFeature('adventure')).toBe(false)
  })

  it('has no switch outside the test build', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true' })
    const premium = await import('@/use/usePremium')
    premium.setTestFree(true)
    expect(premium.isFreeTime()).toBe(false)
  })
})

describe('Lamby and the free time', () => {
  it('is asked "why is everything free" only while it runs', async () => {
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_FREE_UNTIL: '2099-01-01' })
    const help = await import('@/data/lambiHelp')
    const area = help.HELP.find((a) => a.id === 'plus')!
    const ids = (lang: 'de' | 'en') => help.helpQuestions(area, lang).map((x) => x.id)
    expect(ids('de')).toContain('freetime')
    expect(ids('en')).toContain('freetime')
    await load({ VITE_PREMIUM_TEASER: 'true', VITE_FREE_UNTIL: '2020-01-01' })
    const later = await import('@/data/lambiHelp')
    expect(later.helpQuestions(later.HELP.find((a) => a.id === 'plus')!, 'de').map((x) => x.id)).not.toContain('freetime')
  })
})

describe('the store builds', () => {
  const read = (file: string) => readFileSync(join(__dirname, '..', '.github', 'workflows', file), 'utf8')
  it('carry the last day of the free time', () => {
    for (const f of ['ios-build.yml', 'android-pack-build.yml', 'android-build.yml']) {
      expect(read(f), f).toMatch(/VITE_FREE_UNTIL:\s*"2027-02-28"/)
    }
  })
})

describe('the request for a rating', () => {
  const open = vi.fn(async () => true)

  async function card(env: Record<string, string> = { VITE_PREMIUM_TEASER: 'true' }) {
    await load(env)
    vi.doMock('@/utils/openExternal', () => ({ openExternal: open, default: open }))
    open.mockClear()
    const { default: RateAsk } = await import('@/components/molecules/RateAsk.vue')
    const w = mount(RateAsk, { global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()
    return w
  }

  it('shows in a store build, and only there', async () => {
    expect((await card()).find('[data-test="rate-ask"]').exists()).toBe(true)
    expect((await card({ VITE_PREMIUM_TEASER: 'false' })).find('[data-test="rate-ask"]').exists()).toBe(false)
  })

  it('opens the store page once and is gone for good after that', async () => {
    const w = await card()
    await w.find('[data-test="rate-go"]').trigger('click')
    await flushPromises()
    expect(open).toHaveBeenCalledTimes(1)
    expect(String(open.mock.calls[0]?.[0])).toMatch(/apps\.apple\.com|play\.google\.com/)
    expect(w.find('[data-test="rate-ask"]').exists()).toBe(false)
    vi.resetModules()
    const { default: RateAsk } = await import('@/components/molecules/RateAsk.vue')
    const again = mount(RateAsk, { global: { plugins: [i18n] } })
    expect(again.find('[data-test="rate-ask"]').exists()).toBe(false)
  })

  it('stays when the parental gate is not passed', async () => {
    const w = await card()
    open.mockResolvedValueOnce(false)
    await w.find('[data-test="rate-go"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="rate-ask"]').exists()).toBe(true)
  })

  it('goes away with "no, thank you", and does not come a fourth time', async () => {
    const w = await card()
    await w.find('[data-test="rate-later"]').trigger('click')
    expect(w.find('[data-test="rate-ask"]').exists()).toBe(false)
    expect(open).not.toHaveBeenCalled()
    localStorage.setItem('lk-rate-ask-v1', JSON.stringify({ shown: 3, done: false }))
    vi.resetModules()
    const { default: RateAsk } = await import('@/components/molecules/RateAsk.vue')
    expect(mount(RateAsk, { global: { plugins: [i18n] } }).find('[data-test="rate-ask"]').exists()).toBe(false)
  })
})
