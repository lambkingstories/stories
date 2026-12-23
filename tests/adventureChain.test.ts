/**
 * The adventures open one after the other, the Old and the New Testament each on their own (Anton, 22.12.2026); on the first visit of the
 * adventure page Lamby welcomes the child and asks where to begin.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { journeys, loadPreviewJourneys } from '@/data/adventures'
import useAdventure from '@/use/useAdventure'
import { firstOf, openAdventures, openedBy, testamentOf } from '@/utils/adventureChain'
import { inBibleOrder } from '@/utils/continueJourney'

const h = vi.hoisted(() => {
  // a few more adventures than the test build has, of both testaments
  for (const name of ['ADAM', 'NOAH', 'WEIHNACHTEN', 'TAUFE']) vi.stubEnv(`VITE_SHOW_${name}`, 'true')
  return { push: vi.fn(), replace: vi.fn(), query: {} as Record<string, string>, params: {} as Record<string, string> }
})
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: h.params, query: h.query, name: 'app-adventure' }),
  useRouter: () => ({ push: h.push, replace: h.replace, back: vi.fn(), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn() })
}))
vi.mock('@/use/useSfx', () => ({
  default: () => ({ play: vi.fn(), preload: vi.fn(), stopAll: vi.fn(), lengthOf: () => 0, enabled: { value: true }, setEnabled: vi.fn(), toggle: vi.fn(), playedSince: () => true })
}))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: messages as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body }
const adv = useAdventure()

const finish = (id: string) => {
  for (const stage of journeys.find((j) => j.id === id)!.stages) adv.completeStage(id, stage.id)
}
const inDoc = (test: string) => document.body.querySelector<HTMLElement>(`[data-test="${test}"]`)

beforeAll(async () => {
  await loadPreviewJourneys()
})
beforeEach(() => {
  localStorage.clear()
  for (const j of journeys) adv.reset(j.id)
  h.query = {}
  h.params = {}
  h.push.mockClear()
  h.replace.mockClear()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('which adventures are open', () => {
  const open = () => openAdventures(journeys, adv.progressOf)
  const side = (s: 'old' | 'new') => inBibleOrder(journeys).filter((j) => testamentOf(j.id) === s).map((j) => j.id)
  const openOf = (s: 'old' | 'new') => side(s).filter((id) => open().has(id))

  it('at the start the first one of each testament', () => {
    expect(testamentOf('josef')).toBe('old')
    expect(testamentOf('weihnachten')).toBe('new')
    expect(firstOf('old', journeys)?.id).toBe('adam-eva')
    expect(firstOf('new', journeys)?.id).toBe('weihnachten')
    expect([...open()].sort()).toEqual(['adam-eva', 'weihnachten'])
  })

  it('every finished adventure opens three more: two of its testament and one of the other', () => {
    finish('adam-eva')
    expect(openOf('old')).toEqual(side('old').slice(0, 3))
    expect(openOf('new')).toEqual(side('new').slice(0, 2))
    const opened = openedBy('adam-eva', journeys, adv.progressOf).map((j) => j.id)
    expect(opened.sort()).toEqual([...side('old').slice(1, 3), ...side('new').slice(1, 2)].sort())
    finish('weihnachten')
    expect(openOf('old')).toEqual(side('old').slice(0, 4))
    expect(openOf('new')).toEqual(side('new').slice(0, 4))
  })

  it('a testament without more adventures hands its share to the other one', () => {
    const old = side('old')
    const fresh = side('new')
    old.forEach(finish)
    expect(openOf('new')).toEqual(fresh)
  })

  it('an adventure that was already begun stays open', () => {
    const last = side('old').at(-1)!
    expect(open().has(last)).toBe(false)
    adv.completeStage(last, 1)
    expect(open().has(last)).toBe(true)
  })

  it('starting an adventure again closes nothing', async () => {
    const { default: useAdventureLock } = await import('@/use/useAdventureLock')
    const lock = useAdventureLock()
    finish('adam-eva')
    const before = [...open()].sort()
    lock.keepWhatIsOpen('adam-eva')
    adv.reset('adam-eva')
    for (const id of before) expect(lock.isWaiting(id), id).toBe(false)
  })
})

describe('the adventure page', () => {
  const page = async () => {
    const { default: Home } = await import('@/views/app/AppAdventureHomeView.vue')
    const w = mount(Home, opts)
    await flushPromises()
    return w
  }

  it('welcomes on the first visit only, and a testament can be picked there', async () => {
    const w = await page()
    expect(inDoc('adventure-welcome')).toBeTruthy()
    expect(document.body.textContent).toContain('Los geht es mit „Adam und Eva“')
    expect(document.body.textContent).toContain('Los geht es mit „Weihnachten“')
    inDoc('welcome-new')!.click()
    await flushPromises()
    expect(inDoc('adventure-welcome')).toBeNull()
    expect(document.body.querySelector('.dlg-title')?.textContent).toBe('Weihnachten')
    w.unmount()
    const again = await page()
    expect(inDoc('adventure-welcome')).toBeNull()
    again.unmount()
  })

  it('says where it goes on when the child has begun already', async () => {
    finish('adam-eva')
    const w = await page()
    expect(document.body.textContent).toContain('Weiter mit „Noah“')
    w.unmount()
  })

  it('shows a waiting adventure with a lock; a tap says what comes first and leads there', async () => {
    localStorage.setItem('lk-adventure-intro-v1', '1')
    const w = await page()
    const noah = w.get('button.tile[data-journey="noah"]')
    expect(noah.classes()).toContain('is-waiting')
    expect(noah.text()).toContain('Bald offen')
    await noah.trigger('click')
    await flushPromises()
    expect(inDoc('chain-text')?.textContent).toContain('öffnet drei neue')
    inDoc('chain-go')!.click()
    await flushPromises()
    expect(inDoc('chain-text')).toBeNull()
    expect(document.body.querySelector('.dlg-title')?.textContent).toBe('Adam und Eva')
    w.unmount()
  })

  it('names the adventure the child has begun, not the first of the chain', async () => {
    adv.completeStage('josef', 1)
    const w = await page()
    const josef = journeys.find((j) => j.id === 'josef')!.title
    expect(document.body.textContent).toContain(`Weiter mit „${josef}“`)
    expect(document.body.textContent).not.toContain('Weiter mit „Adam und Eva“')
    w.unmount()
  })

  it('takes the sign of a waiting adventure from the address, so that going back does not show the window again', async () => {
    localStorage.setItem('lk-adventure-intro-v1', '1')
    h.query = { locked: 'josef' }
    const w = await page()
    expect(h.replace).toHaveBeenCalledWith({ name: 'app-adventure', query: {} })
    w.unmount()
  })

  it('the lock window leads to what the child has begun, not to the first of the chain', async () => {
    localStorage.setItem('lk-adventure-intro-v1', '1')
    adv.completeStage('noah', 1)
    const w = await page()
    await w.get('button.tile[data-journey="josef"]').trigger('click')
    await flushPromises()
    expect(inDoc('chain-go')?.textContent).toContain(journeys.find((j) => j.id === 'noah')!.title)
    w.unmount()
  })

  it('has a heading for each testament', async () => {
    localStorage.setItem('lk-adventure-intro-v1', '1')
    const w = await page()
    expect(w.get('#testament-old').text()).toBe('Altes Testament')
    expect(w.get('#testament-new').text()).toBe('Neues Testament')
    w.unmount()
  })

  it('a link to a waiting adventure leads here and says why, without the welcome', async () => {
    h.query = { locked: 'josef' }
    const w = await page()
    expect(inDoc('chain-text')?.textContent).toContain('öffnet drei neue')
    expect(document.body.textContent).toContain('Gerade geht es weiter mit „Adam und Eva“')
    expect(inDoc('adventure-welcome')).toBeNull()
    w.unmount()
  })

  it('the map of a waiting adventure sends back to the list', async () => {
    const { default: MapView } = await import('@/views/app/AppAdventureView.vue')
    h.params = { journeyId: 'noah' }
    const w = mount(MapView, opts)
    await flushPromises()
    expect(h.replace).toHaveBeenCalledWith({ name: 'app-adventure', query: { locked: 'noah' } })
    w.unmount()
  })
})
