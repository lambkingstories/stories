/**
 * The tab "Spielen" (Anton 6.12.2026): the sixth tab, Lambi's stall on top with the feeding buttons, "Me" shows only the achievements and a gear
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

  it('shows Lambi\'s stall at the top, with both feeding buttons off while she is not hungry', async () => {
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    expect(w.get('[data-test="games-title"]').text()).toBe('Spielen')
    expect(w.find('[data-test="lambi-stall"]').exists()).toBe(true)
    expect(w.find('.stall-feed').exists()).toBe(true)
    // four painted foods (hay, apple, grass, carrot), no water (Anton 6.12.2026)
    for (const f of ['heu', 'apfel', 'gras', 'karotte']) expect(w.get(`[data-test="feed-${f}"]`).attributes('disabled')).toBeDefined()
    expect(w.find('[data-test="feed-water"]').exists()).toBe(false)
    expect(w.get('[data-test="stall-feed-line"]').text()).toBe('Lambi ist satt.')
    w.unmount()
  })

  it('lets the child feed her as soon as she is hungry: one of four foods, each a picture with its name for those who cannot see it', async () => {
    useLambiNeeds().reset(Date.now() - 3 * HOUR_MS)
    route.name = 'app-gameroom'
    const { default: Room } = await import('@/views/app/AppGameRoomView.vue')
    const w = mount(Room, opts)
    await flushPromises()
    const apple = w.get('[data-test="feed-apfel"]')
    expect(apple.attributes('disabled')).toBeUndefined()
    expect(apple.attributes('aria-label')).toBe('Apfel')
    // the button is a picture, not writing; only while the picture is missing its name stands there
    expect(apple.get('img.stall-feed-pic').attributes('src')).toContain('images/maskottchen/futter/apfel.webp')
    expect(apple.text()).toBe('')
    await apple.get('img').trigger('error')
    expect(w.get('[data-test="feed-apfel"]').text()).toBe('Apfel')
    const before = useLambiNeeds().fed.value.n
    await apple.trigger('click')
    expect(useLambiNeeds().fed.value.n).toBe(before + 1)
    expect(useLambiNeeds().fed.value.food).toBe('apfel')
    // at once she is "on her way" and all the plates wait
    expect(w.get('[data-test="stall-feed-line"]').text()).toContain('kommt gleich')
    for (const f of ['heu', 'apfel', 'gras', 'karotte']) expect(w.get(`[data-test="feed-${f}"]`).attributes('disabled')).toBeDefined()
    await w.get('[data-test="feed-karotte"]').trigger('click')
    expect(useLambiNeeds().fed.value.food).toBe('apfel')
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
