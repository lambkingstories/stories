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
import { firstOf, lockedBehind, testamentOf } from '@/utils/adventureChain'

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

describe('the two chains', () => {
  const waits = (id: string) => lockedBehind(id, journeys, adv.progressOf)?.id ?? null

  it('the first of each testament is open, the others wait for the one before them', () => {
    expect(testamentOf('josef')).toBe('old')
    expect(testamentOf('weihnachten')).toBe('new')
    expect(firstOf('old', journeys)?.id).toBe('adam-eva')
    expect(firstOf('new', journeys)?.id).toBe('weihnachten')
    expect(waits('adam-eva')).toBeNull()
    expect(waits('weihnachten')).toBeNull()
    expect(waits('noah')).toBe('adam-eva')
    expect(waits('josef')).toBe('noah')
    expect(waits('taufe')).toBe('weihnachten')
  })

  it('finishing all stages opens the next one, in its testament only', () => {
    finish('adam-eva')
    expect(waits('noah')).toBeNull()
    expect(waits('josef')).toBe('noah')
    expect(waits('taufe')).toBe('weihnachten')
    finish('weihnachten')
    expect(waits('taufe')).toBeNull()
  })

  it('an adventure that was already begun stays open', () => {
    adv.completeStage('josef', 1)
    expect(waits('josef')).toBeNull()
  })

  it('starting an adventure again closes nothing', async () => {
    const { default: useAdventureLock } = await import('@/use/useAdventureLock')
    const lock = useAdventureLock()
    // begun out of turn (older progress), then started again
    adv.completeStage('josef', 1)
    lock.keepWhatIsOpen('josef')
    adv.reset('josef')
    expect(lock.waitsFor('josef')).toBeNull()
    // a finished adventure that is started again still counts for the one after it
    finish('adam-eva')
    lock.keepWhatIsOpen('adam-eva')
    adv.reset('adam-eva')
    expect(lock.waitsFor('noah')).toBeNull()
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
    expect(noah.text()).toContain('Nach „Adam und Eva“')
    await noah.trigger('click')
    await flushPromises()
    expect(inDoc('chain-text')?.textContent).toContain('wenn du „Adam und Eva“ geschafft hast')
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
    expect(inDoc('chain-text')?.textContent).toContain('„Noah“')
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
