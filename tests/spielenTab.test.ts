/**
 * The tab "Spielen" (Anton 6.12.2026): the sixth tab, Lamby's stall on top with the feeding buttons, "Me" shows only the achievements and a gear
 * that opens the settings page.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'
import useLambiNeeds, { HOUR_MS } from '@/use/useLambiNeeds'
import useLambi from '@/use/useLambi'
import { routeToNav } from '@/use/useAppNav'

vi.stubGlobal('APP_VERSION', 'test')
vi.stubGlobal('indexedDB', { open: () => ({ addEventListener: () => {}, removeEventListener: () => {} }) })
vi.mock('@/components/atoms/ZLanguageSwitcher.vue', () => ({ default: { template: '<span />' } }))
vi.mock('@/use/useCelebration', () => ({ default: () => ({ celebrate: vi.fn(), stop: vi.fn() }) }))
vi.mock('@/use/useSfx', () => ({
  default: () => ({ play: vi.fn(), preload: vi.fn(), stopAll: vi.fn(), lengthOf: () => 0, enabled: { value: true }, setEnabled: vi.fn(), toggle: vi.fn(), playedSince: () => true })
}))
const route = { params: {} as Record<string, string>, query: {} as Record<string, string>, name: 'app-profile' }
vi.mock('vue-router', async (orig) => {
  const real = await orig<typeof import('vue-router')>()
  return { ...real, useRoute: () => route, useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn() }) }
})

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: withGameTexts(messages) as never, missingWarn: false, fallbackWarn: false })
const RouterLink = { props: ['to'], template: '<a class="rl"><slot /></a>' }
const opts = { global: { plugins: [i18n], components: { 'router-link': RouterLink }, stubs: { ParentSheet: true, TestUnlock: true, LkCompanion: true, AvatarPickerModal: true, ZLanguageSwitcher: true } }, attachTo: document.body }

beforeEach(() => {
  localStorage.clear()
  useLambi().reset()
  useLambiNeeds().reset(Date.now())
  route.name = 'app-profile'
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('the tab Spielen', () => {
  it('is its own tab with the game room as its page', () => {
    expect(routeToNav('app-gameroom')).toBe('spielen')
    expect(routeToNav('app-settings')).toBe('profile')
  })

  it('shows Lamby\'s stall at the very bottom, below the games, with one small carrot that is off while she is not hungry', async () => {
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    expect(w.get('[data-test="games-title"]').text()).toBe('Spielen')
    const stall = w.get('[data-test="lambi-stall"]')
    const rooms = w.findAll('.gr-room')
    expect(rooms[rooms.length - 1]!.element.compareDocumentPosition(stall.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // below the stall: who has won how often
    expect(stall.element.compareDocumentPosition(w.get('[data-test="game-wins"]').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // one carrot, no row of food buttons, no water, no game of the day, no trophy shelf, no things for the stall (Anton 6.12.2026)
    const carrot = w.get('[data-test="stall-carrot"]')
    expect(carrot.attributes('disabled')).toBeDefined()
    expect(carrot.attributes('aria-label')).toBe('Lamby ist satt.')
    expect(carrot.get('img').attributes('src')).toContain('images/maskottchen/futter/karotte.webp')
    expect(carrot.text()).toBe('')
    expect(w.findAll('[data-test^="feed-"]')).toHaveLength(0)
    expect(w.find('[data-test="lambi-day"]').exists()).toBe(false)
    expect(w.find('[data-test="lambi-shelf"]').exists()).toBe(false)
    expect(w.find('.stall-thing').exists()).toBe(false)
    w.unmount()
  })

  it('lets the child feed her as soon as she is hungry: a tap on the carrot, and at once she is on her way', async () => {
    useLambiNeeds().reset(Date.now() - 3 * HOUR_MS)
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    const carrot = w.get('[data-test="stall-carrot"]')
    expect(carrot.attributes('disabled')).toBeUndefined()
    expect(carrot.classes()).toContain('is-hungry')
    expect(carrot.attributes('aria-label')).toBe('Lamby hat Hunger. Gib ihr eine Möhre.')
    expect(w.get('[data-test="stall-state"]').text()).toBe('Lamby hat Hunger. Gib ihr eine Möhre.')
    const before = useLambiNeeds().fed.value.n
    await carrot.trigger('click')
    expect(useLambiNeeds().fed.value.n).toBe(before + 1)
    expect(useLambiNeeds().fed.value.food).toBe('karotte')
    // at once she is "on her way" and the carrot waits
    expect(w.get('[data-test="stall-state"]').text()).toContain('kommt gleich')
    expect(w.get('[data-test="stall-carrot"]').attributes('disabled')).toBeDefined()
    await w.get('[data-test="stall-carrot"]').trigger('click')
    expect(useLambiNeeds().fed.value.n).toBe(before + 1)
    w.unmount()
  })
})

describe('Me and the settings', () => {
  it('"Me" shows the gear and the achievements, not the long settings', async () => {
    const { default: Profile } = await import('@/views/app/AppProfileView.vue')
    const w = mount(Profile, opts)
    await flushPromises()
    expect(w.find('[data-test="open-settings"]').exists()).toBe(true)
    expect(w.find('[data-test="settings-back"]').exists()).toBe(false)
    expect(w.find('.parent-open').exists()).toBe(false)
    w.unmount()
  })

  it('the settings page has the way back to "Me" and no gear', async () => {
    route.name = 'app-settings'
    const { default: Profile } = await import('@/views/app/AppProfileView.vue')
    const w = mount(Profile, opts)
    await flushPromises()
    expect(w.find('[data-test="settings-back"]').exists()).toBe(true)
    expect(w.find('[data-test="open-settings"]').exists()).toBe(false)
    expect(w.find('.parent-open').exists()).toBe(true)
    expect(w.find('.my-tiles').exists()).toBe(false)
    w.unmount()
  })
})
