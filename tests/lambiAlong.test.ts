import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { readFileSync } from 'node:fs'
import LambiPath from '@/components/molecules/LambiPath.vue'
import useLambi from '@/use/useLambi'
import { MAP_SAYS, mapMoment } from '@/data/lambiAlong'

const base = { total: 12, done: 0, justDone: false, examOpen: false, examDone: false }
const i18n = createI18n({ legacy: false, locale: 'de', messages: { de: {}, en: {} } })
const spot = { x: 0.2, y: 0.5, d: 0.05 }

describe('what Lambi says on the map', () => {
  it('tells how far the way is', () => {
    expect(mapMoment(base)).toBe('start')
    expect(mapMoment({ ...base, done: 3 })).toBe('back')
    expect(mapMoment({ ...base, done: 3, justDone: true })).toBe('on')
    expect(mapMoment({ ...base, done: 6, justDone: true })).toBe('half')
    expect(mapMoment({ ...base, done: 11, justDone: true })).toBe('one')
    expect(mapMoment({ ...base, done: 12, examOpen: true })).toBe('exam')
    expect(mapMoment({ ...base, done: 12, examDone: true })).toBe('done')
  })
})

describe('Lambi on the map (Anton 3.12.2026: he comes along on the adventure)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useLambi().reset()
    useLambi().setAlong(true)
  })
  afterEach(() => vi.useRealTimers())

  const make = () => mount(LambiPath, { props: { spot, aspect: 4.6, moment: 'start' as const }, global: { plugins: [i18n] } })

  it('says where they are, and a tap offers to go on or alone', async () => {
    const w = make()
    await vi.advanceTimersByTimeAsync(800)
    expect(w.text()).toContain(MAP_SAYS.start.de)
    await w.find('[data-test="lambi-path-body"]').trigger('click')
    await w.find('[data-test="path-go"]').trigger('click')
    expect(w.emitted('open')).toHaveLength(1)
    await w.find('[data-test="lambi-path-body"]').trigger('click')
    await w.find('[data-test="path-alone"]').trigger('click')
    expect(useLambi().along.value).toBe(false)
    w.unmount()
  })

  it('hops from the finished stage to the next one when the light runs', async () => {
    const w = mount(LambiPath, {
      props: { spot: { x: 0.4, y: 0.5, d: 0.05 }, from: spot, way: [[0.22, 0.5], [0.25, 0.5], [0.28, 0.5]] as [number, number][], go: false, aspect: 4.6, moment: 'on' as const },
      global: { plugins: [i18n] }
    })
    const fx = () => Number((w.element as HTMLElement).style.getPropertyValue('--fx'))
    expect(fx()).toBeCloseTo(0.2 - 0.05 * 0.62)
    await w.setProps({ go: true })
    await vi.advanceTimersByTimeAsync(3500)
    expect(fx()).toBeCloseTo(0.4 - 0.05 * 0.62)
    expect(w.text()).toContain(MAP_SAYS.on.de)
    w.unmount()
  })

  it('is on the map only while he comes along, and the game room of Lambi offers it', () => {
    expect(readFileSync('src/views/app/AppAdventureView.vue', 'utf-8')).toContain('v-if="lambiAlong"')
    expect(readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')).toContain('data-test="play-adventure"')
    expect(readFileSync('src/views/app/AppAdventureStageView.vue', 'utf-8')).toContain("useLambi().cheer('part')")
  })
})
