/**
 * Lamby's hunger (Anton 6.12.2026): once an hour she goes to her stall, where one can see her eat. (The water was taken out again the same day.)
 */
import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import LambiStall from '@/components/molecules/LambiStall.vue'
import useLambi from '@/use/useLambi'
import useLambiNeeds, { AUTO_GRACE_MS, dueNeed, firstNeeds, HOUR_MS, MEAL_MS, readNeeds } from '@/use/useLambiNeeds'
import { STALL_UI } from '@/data/lambiStall'

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const read = (p: string) => readFileSync(p, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))

describe('when she is hungry', () => {
  it('is hungry once an hour', () => {
    const t0 = 10 * HOUR_MS
    const s = firstNeeds(t0)
    expect(dueNeed(s, t0)).toBeNull()
    expect(dueNeed(s, t0 + HOUR_MS - 1)).toBeNull()
    expect(dueNeed(s, t0 + HOUR_MS)).toBe('eat')
  })

  it('is hungry only once however long the app was closed, and a clock turned back does not keep her hungry for hours', () => {
    const t0 = 10 * HOUR_MS
    expect(dueNeed({ eat: t0 - 50 * HOUR_MS }, t0)).toBe('eat')
    const later = readNeeds(JSON.stringify({ eat: t0 + 5 * HOUR_MS, visit: null }), t0)
    expect(later.eat).toBe(t0)
    expect(readNeeds('rubbish', t0)).toEqual(firstNeeds(t0))
    // what an older version kept about drinking is left out
    expect(readNeeds(JSON.stringify({ eat: 1, drink: 2, visit: 'drink' }), t0)).toEqual({ eat: 1, visit: null })
    expect(readNeeds(JSON.stringify({ eat: 1, drink: 2, visit: 'eat' }), t0).visit).toBe('eat')
  })

  it('a meal sets the time to now, and a visit to the stall is remembered until the meal is over', () => {
    const needs = useLambiNeeds()
    needs.reset(1000)
    // after an hour she is hungry (the child can feed her), ten minutes later she goes to the stall by herself
    expect(needs.wants(1000 + HOUR_MS - 1)).toEqual({ eat: false })
    expect(needs.wants(1000 + HOUR_MS)).toEqual({ eat: true })
    expect(needs.due(1000 + HOUR_MS)).toBeNull()
    expect(needs.due(1000 + HOUR_MS + AUTO_GRACE_MS)).toBe('eat')
    needs.setVisit('eat')
    expect(needs.visit.value).toBe('eat')
    needs.setBusy('eat')
    needs.finish('eat', 1000 + HOUR_MS)
    expect(needs.busy.value).toBeNull()
    expect(needs.wants(1000 + HOUR_MS)).toEqual({ eat: false })
    expect(MEAL_MS.eat).toBeGreaterThan(20000)
  })

  it('eats what the child gave her; when she goes by herself it is her hay', () => {
    const needs = useLambiNeeds()
    needs.reset(1000)
    // the child gives a carrot (one small button in the stall, no row of foods)
    needs.feed()
    expect(needs.food.value).toBe('karotte')
    const n = needs.fed.value.n
    needs.ownMeal()
    expect(needs.food.value).toBe('heu')
    expect(needs.fed.value.n).toBe(n)
  })
})

describe('in the stall', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useLambi().reset()
    useLambiNeeds().reset()
  })
  afterEach(() => {
    vi.useRealTimers()
    useLambi().reset()
    useLambiNeeds().reset()
  })

  it('shows her at the hay rack munching while she eats, and says so in words', async () => {
    const w = mount(LambiStall, { global: { plugins: [i18n] } })
    useLambi().pin(0, 0)
    await w.vm.$nextTick()
    expect(w.get('[data-test="stall-state"]').text()).toBe(STALL_UI.de.inside)
    useLambiNeeds().setBusy('eat')
    await w.vm.$nextTick()
    expect(w.get('[data-test="stall-state"]').text()).toBe(STALL_UI.de.eating)
    expect(w.get('[data-test="stall-lamb"]').classes()).toContain('is-eat')
    const first = w.get('[data-test="stall-lamb"]').attributes('src')
    await vi.advanceTimersByTimeAsync(500)
    expect(w.get('[data-test="stall-lamb"]').attributes('src')).not.toBe(first)
    expect(w.get('[data-test="stall-lamb"]').attributes('src')).toContain('essen-')
    useLambiNeeds().setBusy(null)
    await w.vm.$nextTick()
    expect(w.get('[data-test="stall-state"]').text()).toBe(STALL_UI.de.inside)
    w.unmount()
  })

  it('does not show a meal when she is not at home', async () => {
    const w = mount(LambiStall, { global: { plugins: [i18n] } })
    useLambiNeeds().setBusy('eat')
    await w.vm.$nextTick()
    expect(w.find('[data-test="stall-lamb"]').exists()).toBe(false)
    expect(w.get('[data-test="stall-state"]').text()).toBe(STALL_UI.de.outside)
    w.unmount()
  })

  it('says in the instructions, in every language, that she looks after herself', () => {
    for (const lang of ['de', 'en', 'es'] as const) expect(STALL_UI[lang].how.some((r) => /Heu|hay|heno/.test(r[1]))).toBe(true)
  })
})

describe('Lamby on the pages', () => {
  const guide = read('src/components/molecules/LambiGuide.vue')
  it('goes to the stall by herself when she is hungry, without a line that would need a recording', () => {
    expect(guide).toContain('async function goToStall(need: Need | null = null)')
    expect(guide).toContain('const stays = need ? 300 : say(pickLine(REACT.stay![lang.value]), 2200)')
    expect(guide).toContain('needTimer = setInterval(checkNeeds, 15000)')
  })
  it('comes out again after the meal, but stays at home when she was sent there, and goes on with a meal that an app that was closed left unfinished', () => {
    // after her hay at once, after a carrot a little later (another one may come, Anton 8.12.2026)
    expect(guide).toMatch(/function goOutAgain[\s\S]*?lambi\.unpin\(\)/)
    expect(guide).toMatch(/function endMeal[\s\S]*?if \(!needs\.visit\.value\) return[\s\S]*?setTimeout\(goOutAgain, STAY_MS\)[\s\S]*?else goOutAgain\(\)/)
    expect(guide).toMatch(/if \(lambi\.pinned\.value && needs\.visit\.value && !stayTimer\) \{\s+startMeal\(needs\.visit\.value\)/)
  })
  it('hurries to the page (a short pause before she sets off)', () => {
    expect(guide).toContain('250 + Math.random() * (COME_DELAY_MAX_MS - 250)')
  })
})

// (Anton 8.12.2026: three carrots, then she says "thank you, I am full")
describe('three carrots', () => {
  it('takes three, then she is full for an hour', async () => {
    const { default: useNeeds, CARROT_MAX, HOUR_MS: HOUR } = await import('@/use/useLambiNeeds')
    const needs = useNeeds()
    needs.reset()
    const t = Date.now()
    expect(needs.carrotsLeft(t)).toBe(CARROT_MAX)
    expect([needs.feed(t), needs.feed(t + 1), needs.feed(t + 2)]).toEqual([true, true, true])
    expect(needs.carrotsLeft(t + 3)).toBe(0)
    expect(needs.feed(t + 3)).toBe(false)
    expect(needs.feed(t + HOUR + 10)).toBe(true)
    expect(needs.carrotsLeft(t + HOUR + 11)).toBe(CARROT_MAX - 1)
    needs.reset()
  })

  it('says thank you with a recording in German and English', async () => {
    const { STALL_UI } = await import('@/data/lambiStall')
    const { clipsFor } = await import('@/use/useLambiVoice')
    for (const lang of ['de', 'en'] as const) expect(clipsFor([STALL_UI[lang].full], lang)).toHaveLength(1)
  })
})
