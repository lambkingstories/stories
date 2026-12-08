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
    // (the carrot can be given at any time, Anton 8.12.2026: "die Möhre funktioniert nicht"; it only nods while she is hungry)
    const carrot = w.get('[data-test="stall-carrot"]')
    expect(carrot.attributes('disabled')).toBeUndefined()
    expect(carrot.classes()).not.toContain('is-hungry')
    expect(carrot.attributes('aria-label')).toBe('Gib Lamby eine Möhre.')
    expect(carrot.get('img').attributes('src')).toContain('images/maskottchen/futter/karotte.webp')
    expect(carrot.text()).toBe('')
    expect(w.findAll('[data-test^="feed-"]')).toHaveLength(0)
    expect(w.find('[data-test="lambi-day"]').exists()).toBe(false)
    expect(w.find('[data-test="lambi-shelf"]').exists()).toBe(false)
    expect(w.find('.stall-thing').exists()).toBe(false)
    w.unmount()
  })

  it('feeds her also when she is not hungry: a tap on the carrot and she is on her way', async () => {
    useLambiNeeds().reset(Date.now())
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    vi.useFakeTimers()
    // (a page with room: she is seen running home)
    const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 20, top: 400, right: 360, bottom: 620, width: 340, height: 220, x: 20, y: 400, toJSON: () => ({}) } as DOMRect)
    const before = useLambiNeeds().fed.value.n
    await w.get('[data-test="stall-carrot"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-test="stall-state"]').text()).toContain('kommt gleich')
    expect(document.querySelector('[data-test="stall-walker"]')).not.toBeNull()
    await vi.advanceTimersByTimeAsync(2400)
    expect(document.querySelector('[data-test="stall-walker"]')).toBeNull()
    expect(useLambiNeeds().fed.value.n).toBe(before + 1)
    box.mockRestore()
    vi.useRealTimers()
    w.unmount()
  })

  it('takes one carrot, says thank you and walks out again (Anton 8.12.2026)', async () => {
    const lambi = (await import('@/use/useLambi')).default()
    const needs = useLambiNeeds()
    needs.reset(Date.now())
    lambi.pin(0, 0)
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    vi.useFakeTimers()
    const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 20, top: 400, right: 360, bottom: 620, width: 340, height: 220, x: 20, y: 400, toJSON: () => ({}) } as DOMRect)
    needs.feed()
    needs.setBusy('eat')
    await flushPromises()
    needs.finish('eat')
    await flushPromises()
    expect(w.get('[data-test="stall-say"]').text()).toBe('Danke, ich bin satt!')
    expect(w.get('[data-test="stall-carrot"]').classes()).toContain('is-gone')
    lambi.unpin()
    await flushPromises()
    expect(document.querySelector('[data-test="stall-walker"]')).not.toBeNull()
    expect(w.get('[data-test="stall-state"]').text()).toBe('Lamby ist unterwegs.')
    await vi.advanceTimersByTimeAsync(2400)
    expect(document.querySelector('[data-test="stall-walker"]')).toBeNull()
    box.mockRestore()
    vi.useRealTimers()
    needs.reset()
    w.unmount()
  })

  it('has a round button at the stall that opens her settings and the words about her in a window (Anton 8.12.2026)', async () => {
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, { ...opts, attachTo: document.body })
    await flushPromises()
    expect(document.querySelector('[data-test="stall-sheet"]')).toBeNull()
    expect(w.find('[data-test="stall-active"]').exists()).toBe(false)
    await w.get('[data-test="stall-settings"]').trigger('click')
    const sheet = document.querySelector('[data-test="stall-sheet"]')!
    expect(sheet).not.toBeNull()
    expect(sheet.querySelector('[role="dialog"]')!.getAttribute('aria-modal')).toBe('true')
    expect(sheet.querySelector('[data-test="stall-active"]')).not.toBeNull()
    expect(sheet.querySelector('[data-test="stall-volume"]')).not.toBeNull()
    expect(sheet.querySelector('[data-test="stall-how"]')!.textContent).toContain('Möhre')
    // switched off in the window: the stall stays on the page with one line and the round button (the way back)
    ;(sheet.querySelector('[data-test="stall-off"]') as HTMLElement).click()
    await flushPromises()
    ;(document.querySelector('[data-test="stall-sheet-close"]') as HTMLElement).click()
    await flushPromises()
    expect(w.find('[data-test="stall-house"]').exists()).toBe(false)
    expect(w.get('[data-test="lambi-stall"]').text()).toContain('ausgeschaltet')
    expect(w.find('[data-test="stall-settings"]').exists()).toBe(true)
    ;(await import('@/use/useLambi')).default().setEnabled(true)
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
    vi.useFakeTimers()
    const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 20, top: 400, right: 360, bottom: 620, width: 340, height: 220, x: 20, y: 400, toJSON: () => ({}) } as DOMRect)
    const before = useLambiNeeds().fed.value.n
    await carrot.trigger('click')
    await flushPromises()
    // at once she is "on her way" and the carrot waits
    expect(w.get('[data-test="stall-state"]').text()).toContain('kommt gleich')
    expect(w.get('[data-test="stall-carrot"]').attributes('disabled')).toBeDefined()
    await w.get('[data-test="stall-carrot"]').trigger('click')
    await vi.advanceTimersByTimeAsync(2400)
    expect(useLambiNeeds().fed.value.n).toBe(before + 1)
    expect(useLambiNeeds().fed.value.food).toBe('karotte')
    box.mockRestore()
    vi.useRealTimers()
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
