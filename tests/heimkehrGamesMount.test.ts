/**
 * The three new games of "Die Heimkehr: Ein neues Haus für den HERRN" (`heimkehr`), mounted with sample data and played through:
 * - `umladen` = GameUmladen ("Carry the bowls over"): lifting a bowl by a tap on its place, setting it down again, an empty place, a bowl onto a bigger one and onto a smaller one (the cross, a mistake, the bowl springs back),
 *   "One move back", "Start again", "Help me", the arrow keys, both rounds with the shortest ways, the end with the verse (Ezra 1,6), stars, English and Spanish;
 * - `hebebaum` = GameHebebaum ("The lever"): the prop by the two arrow buttons, by a tap on a plate and by the keyboard, a try that does not work (too heavy, not high enough, with and without the way), a try that works,
 *   the next block, both rounds, the verse (Ezra 3,11), "Help me";
 * - `rollenregal` = GameRollenregal ("The roll on the shelf"): the clue cards as a tool in round 1 (darkening), no tool in round 2, a wrong roll, the right roll on the desk, "Help me" clue by clue, the arrow keys,
 *   both rounds, the verse (Ezra 5,11).
 * The new words are mixed into the messages of the app here (`heimkehrNeuI18n.ts`), so that the test does not depend on their place in `i18n/app.ts`.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import spanish from '@/i18n/app.es'
import useTaskProgress from '@/use/useTaskProgress'
import GameUmladen from '@/components/molecules/games/GameUmladen.vue'
import GameHebebaum from '@/components/molecules/games/GameHebebaum.vue'
import GameRollenregal from '@/components/molecules/games/GameRollenregal.vue'
import { vesselSolve } from '@/utils/heimkehrNeu'
import { leverStars, shelfStars, vesselStars } from '@/utils/heimkehrGames'
import { LEVER, SHELF, VESSEL } from './heimkehrSamples'
import { HEIMKEHR_WORDS } from './heimkehrNeuI18n'

const played: string[] = []
vi.mock('@/use/useSfx', () => ({
  default: () => ({
    play: (n: string) => {
      played.push(n)
      return Promise.resolve()
    },
    preload: vi.fn(),
    stopAll: vi.fn(),
    lengthOf: () => 0,
    enabled: { value: true },
    setEnabled: vi.fn(),
    toggle: vi.fn(),
    playedSince: () => true
  })
}))

type Tree = Record<string, Record<string, { adventure: Record<string, unknown> } & Record<string, unknown>>>
function allMessages() {
  const base = { ...(messages as unknown as Tree), ...(spanish as unknown as Tree) }
  const out: Record<string, unknown> = {}
  for (const lang of ['de', 'en', 'es'] as const) {
    const app = base[lang]!.app!
    out[lang] = { ...base[lang], app: { ...app, adventure: { ...app.adventure, ...HEIMKEHR_WORDS[lang] } } }
  }
  return out
}
const MESSAGES = allMessages()
const mk = (locale: 'de' | 'en' | 'es') => createI18n({ legacy: false, locale, fallbackLocale: 'de', messages: MESSAGES as never, missingWarn: false, fallbackWarn: false })
const opts = (locale: 'de' | 'en' | 'es' = 'de') => ({ global: { plugins: [mk(locale)], stubs: { RouterLink: true } }, attachTo: document.body })

let warnings: string[] = []
beforeEach(() => {
  played.length = 0
  warnings = []
  useTaskProgress().reset()
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation((...a) => {
    warnings.push(a.map(String).join(' '))
  })
  vi.spyOn(console, 'error').mockImplementation((...a) => {
    warnings.push('ERROR ' + a.map(String).join(' '))
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})
const problems = () => warnings.filter((w) => /not defined on instance|is not a function|Unhandled error|ERROR|Missing required prop|Not found/.test(w))
const tick = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}
const count = (name: string) => played.filter((p) => p === name).length
type Wr = ReturnType<typeof mount>
const helpButton = (w: Wr, label = 'Hilf mir') => w.findAll('button').find((b) => b.text() === label)
const button = (w: Wr, label: string) => w.findAll('button').find((b) => b.text() === label)
const stillMotion = () =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), onchange: null, dispatchEvent: vi.fn() }))

// ================================================================ umladen
describe('Die Gefäße umladen (umladen)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameUmladen, { props: { game: VESSEL }, ...opts(locale) })
  const col = (w: Wr, p: number) => w.find(`[data-place="${p}"]`)
  const tapTwo = async (w: Wr, from: number, to: number) => {
    await col(w, from).trigger('click')
    await col(w, to).trigger('click')
  }
  const play = async (w: Wr, round: 0 | 1) => {
    const r = VESSEL.rounds[round]!
    for (const [a, b] of vesselSolve(r.stacks, r.goal, r.size)!) await tapTwo(w, a, b)
  }

  it('the goal is the seven bowls of both rounds (3 + 4); the hint, the round, three places that name what stands on them, no drawing; the status line; no help yet', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(7)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Drei Becken stehen auf dem Tisch.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Der Hof des Palastes')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('.gm-col')).toHaveLength(3)
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 3 Becken, oben kleinstes Becken')
    expect(col(w, 1).attributes('aria-label')).toBe('Kiste, leer')
    expect(col(w, 2).attributes('aria-label')).toBe('Karren, leer')
    expect(w.findAll('.gm-bowl')).toHaveLength(3)
    expect(w.text()).toContain('Becken auf dem Karren: 0 von 3')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a tap on a place lifts its top bowl (a ring, a soft tone, a line that says where to tap); a tap on the same place puts it down; a tap on an empty place says there is nothing and is no mistake', async () => {
    const w = mountIt()
    await col(w, 1).trigger('click')
    expect(w.text()).toContain('Dort liegt nichts.')
    expect(col(w, 1).classes()).not.toContain('sel')
    await col(w, 0).trigger('click')
    expect(col(w, 0).classes()).toContain('sel')
    expect(col(w, 0).attributes('aria-pressed')).toBe('true')
    expect(w.findAll('.gm-bowl.up')).toHaveLength(1)
    expect(w.text()).toContain('Das Becken ist angehoben. Tippe den Platz an, wohin es soll.')
    await col(w, 0).trigger('click')
    expect(col(w, 0).classes()).not.toContain('sel')
    expect(w.findAll('.gm-bowl.up')).toHaveLength(0)
    expect(count('tap')).toBe(2)
    expect(count('snap')).toBe(0)
    expect(count('wrong')).toBe(0)
  })

  it('a bowl that fits is set down (a soft tone, a tick, "Das passt."); a big bowl onto a small one is refused: the cross, the low tone, the text, a mistake, the bowl springs back (nothing is lost)', async () => {
    const w = mountIt()
    await tapTwo(w, 0, 2) // the smallest onto the cart
    expect(count('snap')).toBe(1)
    expect(w.text()).toContain('Das passt.')
    expect(col(w, 2).attributes('aria-label')).toBe('Karren, 1 Becken, oben kleinstes Becken')
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 2 Becken, oben mittleres Becken')
    expect(w.find('.gm-mark').exists()).toBe(true)
    await tapTwo(w, 0, 2) // the middle one onto the smallest: not allowed
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Das große Becken passt nicht auf das kleine.')
    expect(col(w, 2).attributes('aria-label')).toBe('Karren, 1 Becken, oben kleinstes Becken')
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 2 Becken, oben mittleres Becken')
    expect(w.findAll('.gm-bowl.up')).toHaveLength(0) // it sprang back
    expect(useTaskProgress().parts.value).toBe(0)
  })

  it('"Einen Zug zurück" takes the last move back (no mistake, no tone of failure); "Neu anfangen" starts the round again', async () => {
    const w = mountIt()
    await tapTwo(w, 0, 2)
    await tapTwo(w, 0, 1)
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeUndefined()
    await button(w, 'Einen Zug zurück')!.trigger('click')
    expect(col(w, 1).attributes('aria-label')).toBe('Kiste, leer')
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 2 Becken, oben mittleres Becken')
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 3 Becken, oben kleinstes Becken')
    expect(col(w, 2).attributes('aria-label')).toBe('Karren, leer')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(count('wrong')).toBe(0)
  })

  it('a bowl counts once when it lies at its final place on the cart, also after it was taken away and put back', async () => {
    const w = mountIt()
    await tapTwo(w, 0, 2) // 1 on the cart: no (the bigger ones are missing)
    expect(useTaskProgress().parts.value).toBe(0)
    await tapTwo(w, 0, 1)
    await tapTwo(w, 2, 1)
    await tapTwo(w, 0, 2) // the biggest bowl on the cart: counts
    expect(useTaskProgress().parts.value).toBe(1)
    await tapTwo(w, 2, 0) // taken away again
    await tapTwo(w, 0, 2) // and back
    expect(useTaskProgress().parts.value).toBe(1)
  })

  it('both rounds with the shortest ways: "Alle Becken stehen auf dem Karren.", the bright tone; after a moment round 2; the end with the verse (Ezra 1,6), three stars, "Weiter"', async () => {
    const w = mountIt()
    await play(w, 0)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Alle Becken stehen auf dem Karren.')
    expect(w.find('.gm-glow').exists()).toBe(true)
    expect(useTaskProgress().parts.value).toBe(3)
    expect(col(w, 0).attributes('disabled')).toBeDefined()
    await tick(3500)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Vier Becken, auf drei Plätze verteilt.')
    expect(w.findAll('.gm-bowl')).toHaveLength(4)
    expect(col(w, 0).attributes('aria-label')).toBe('Tisch, 2 Becken, oben kleinstes Becken')
    await play(w, 1)
    expect(useTaskProgress().parts.value).toBe(7)
    await tick(3500)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Und alle, die um sie her waren, stärkten ihre Hände mit silbernem und goldenem Geräte, mit Gut und Vieh und Kleinoden.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('every refused move is one mistake: up to four three stars, up to eight two, then one', async () => {
    const w = mountIt()
    for (let i = 0; i < 5; i++) {
      await tapTwo(w, 0, 2)
      await tapTwo(w, 0, 2) // refused: 2 onto 1
      await tapTwo(w, 2, 0) // the small one back
    }
    expect(count('wrong')).toBe(5)
    await play(w, 0)
    await tick(3500)
    await play(w, 1)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([vesselStars(5)])
    expect(vesselStars(5)).toBe(2)
  })

  it('"Hilf mir" appears after fifteen seconds without a tap and lets the place shine that is to be used next (when that bowl is lifted: the place it is to go to); it costs nothing', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    expect(helpButton(w)).toBeDefined()
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Ein Platz leuchtet.')
    expect(w.findAll('.gm-col.shine')).toHaveLength(1)
    expect(col(w, 0).classes()).toContain('shine') // the first move of the shortest way takes the bowl from the table
    await col(w, 0).trigger('click')
    expect(helpButton(w)).toBeUndefined() // a tap starts the count again
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(col(w, 2).classes()).toContain('shine') // the bowl is lifted: the place it is to go to
    expect(col(w, 0).classes()).not.toContain('shine')
    expect(count('wrong')).toBe(0)
  })

  it('the arrow keys go from place to place; the names of the places are text; the pictures take no taps', async () => {
    const w = mountIt()
    ;(col(w, 0).element as HTMLElement).focus()
    await col(w, 0).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(col(w, 1).element)
    await col(w, 1).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(col(w, 2).element)
    await col(w, 2).trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(col(w, 1).element)
    expect(w.findAll('.gm-name').map((n) => n.text())).toEqual(['Tisch', 'Kiste', 'Karren'])
    expect(w.findAll('button')).toHaveLength(3 + 2) // the three places, "Einen Zug zurück" and "Neu anfangen": the bowls, the pictures and the marks are no buttons
  })

  it('English and Spanish words; "less motion" is respected', () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The court of the palace')
    expect(en.find('[data-place="0"]').attributes('aria-label')).toBe('Table, 3 bowls, on top the smallest bowl')
    expect(en.text()).toContain('Bowls on the cart: 0 of 3')
    en.unmount()
    const es = mountIt('es')
    expect(es.find('[data-place="2"]').attributes('aria-label')).toBe('Carro, vacía')
    expect(es.find('[data-place="0"]').attributes('aria-label')).toBe('Mesa, 3 cuencos, arriba el cuenco más pequeño')
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
  })
})

// ================================================================ hebebaum
describe('Der Hebebaum (hebebaum)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameHebebaum, { props: { game: LEVER }, ...opts(locale) })
  const plate = (w: Wr, k: number) => w.find(`[data-plate="${k}"]`)
  const here = (w: Wr) => w.find('.gm-col.here').attributes('data-plate')
  const press = async (w: Wr) => button(w, 'Drücken')!.trigger('click')
  const near = (w: Wr) => w.find('[data-way="near"]')
  const far = (w: Wr) => w.find('[data-way="far"]')
  /** The whole pressing of one try until the next try can be made (950 ms the beam, 700 + 450 ms the spring back). */
  const wait = (ms = 2300) => tick(ms)

  it('the goal is the three blocks (1 + 2); the hint, the round, nine plate columns, the prop at the start, the two arrow buttons, "Drücken" and the golden line as text; no drawing; no help yet', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(3)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Ein Quader, ein Balken, ein Stützstein.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('mittlerer Quader')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('[data-plate]')).toHaveLength(9)
    expect(here(w)).toBe('2')
    expect(plate(w, 2).attributes('aria-label')).toBe('Platte 2, der Stützstein liegt hier')
    expect(plate(w, 4).attributes('aria-label')).toBe('Platte 4 von 9, vom Quader aus gezählt')
    expect(w.text()).toContain('bis hierher')
    expect(near(w).attributes('aria-label')).toBe('Stützstein näher an den Quader')
    expect(far(w).attributes('aria-label')).toBe('Stützstein weiter vom Quader weg')
    expect(button(w, 'Drücken')).toBeDefined()
    expect(w.text()).toContain('Fehlversuche: 0')
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('the prop moves by the arrow buttons (never beyond plate 1 and plate 9), by a tap on a plate and by the arrow keys; a soft tone for each step', async () => {
    const w = mountIt()
    await far(w).trigger('click')
    expect(here(w)).toBe('3')
    await near(w).trigger('click')
    await near(w).trigger('click')
    expect(here(w)).toBe('1')
    expect(near(w).attributes('disabled')).toBeDefined()
    await plate(w, 7).trigger('click')
    expect(here(w)).toBe('7')
    await plate(w, 9).trigger('click')
    expect(far(w).attributes('disabled')).toBeDefined()
    await w.find('.gm-field').trigger('keydown', { key: 'ArrowLeft' })
    expect(here(w)).toBe('8')
    await w.find('.gm-field').trigger('keydown', { key: 'ArrowRight' })
    expect(here(w)).toBe('9')
    expect(count('tap')).toBe(7)
    expect(count('wrong')).toBe(0)
  })

  it('a try with the prop too near does not raise the block high enough: the text says which way to push (round 1), a cross, the low tone, one failed try; nothing else changes and the buttons are free again', async () => {
    const w = mountIt()
    await press(w) // the prop is on plate 2
    expect(button(w, 'Drücken')!.attributes('disabled')).toBeDefined()
    expect(near(w).attributes('disabled')).toBeDefined()
    await tick(1000)
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Der Quader steigt nicht hoch genug. Rücke den Stützstein weiter vom Quader weg.')
    expect(w.find('.gm-mark').exists()).toBe(true)
    await wait(1300)
    expect(here(w)).toBe('2')
    expect(button(w, 'Drücken')!.attributes('disabled')).toBeUndefined()
    expect(w.text()).toContain('Fehlversuche: 1')
    expect(useTaskProgress().parts.value).toBe(0)
  })

  it('a try with the prop too far makes it too heavy for the builders: the text says which way to push (round 1)', async () => {
    const w = mountIt()
    await plate(w, 8).trigger('click')
    await press(w)
    await tick(1000)
    expect(w.text()).toContain('Die Bauleute schaffen es nicht. Rücke den Stützstein näher an den Quader.')
    expect(count('wrong')).toBe(1)
    await wait(1300)
    expect(here(w)).toBe('8')
  })

  it('a try that works (places 4 to 6 in round 1): the rollers slide under the block, a soft tone, a tick, a part counted, "Der Quader liegt auf den Rundhölzern."; after a moment round 2 with the flat block', async () => {
    const w = mountIt()
    await plate(w, 5).trigger('click')
    await press(w)
    await tick(900)
    expect(w.findAll('.gm-roller')).toHaveLength(0)
    await tick(100)
    expect(w.findAll('.gm-roller')).toHaveLength(2) // the rollers slide under the lifted block
    expect(count('snap')).toBe(0)
    await tick(600)
    expect(count('snap')).toBe(1)
    expect(w.text()).toContain('Der Quader liegt auf den Rundhölzern.')
    expect(useTaskProgress().parts.value).toBe(1)
    expect(count('wrong')).toBe(0)
    await tick(1300 + 1800)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Zwei Quader. Probiere den Stützstein aus.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('flacher Quader, leicht')
    expect(here(w)).toBe('9') // the start of the flat block: too heavy
    expect(w.findAll('.gm-roller')).toHaveLength(0)
  })

  it('round 2: no direction in the text; the flat block works on plates 4 to 8, the big one (the foundation stone) only on plate 5; the end with the verse (Ezra 3,11), stars by the failed tries, "Weiter"', async () => {
    const w = mountIt()
    await plate(w, 5).trigger('click')
    await press(w)
    await tick(950 + 600 + 1300 + 1800 + 100)
    expect(here(w)).toBe('9')
    await press(w) // too heavy
    await tick(1000)
    expect(w.text()).toContain('Die Bauleute schaffen es nicht.')
    expect(w.text()).not.toContain('Rücke')
    await wait(1300)
    await plate(w, 8).trigger('click')
    await press(w)
    await tick(950 + 600 + 1300 + 50)
    expect(useTaskProgress().parts.value).toBe(2)
    expect(w.find('.gm-field').attributes('aria-label')).toContain('großer Quader, sehr schwer')
    expect(here(w)).toBe('3')
    await plate(w, 4).trigger('click')
    await press(w)
    await tick(1000)
    expect(w.text()).toContain('Der Quader steigt nicht hoch genug.')
    expect(w.text()).not.toContain('Rücke')
    await wait(1300)
    await plate(w, 6).trigger('click')
    await press(w)
    await tick(1000)
    expect(w.text()).toContain('Die Bauleute schaffen es nicht.')
    await wait(1300)
    await plate(w, 5).trigger('click')
    await press(w)
    await tick(950 + 600 + 20)
    expect(w.text()).toContain('Der Quader liegt an seinem Platz.')
    expect(useTaskProgress().parts.value).toBe(3)
    await tick(1400)
    expect(w.text()).toContain('Und sangen umeinander und lobten und dankten dem HERRN')
    expect(count('wrong')).toBe(3)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([leverStars(3)])
    expect(leverStars(3)).toBe(3)
    expect(problems()).toEqual([])
  })

  it('"Hilf mir" appears after fifteen seconds without a tap and lets the nearest plate that works shine, with the arrow button that leads there; it costs nothing', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Eine Platte leuchtet.')
    expect(w.findAll('.gm-col.shine').map((c) => c.attributes('data-plate'))).toEqual(['4'])
    expect(far(w).classes()).toContain('shine')
    expect(near(w).classes()).not.toContain('shine')
    await far(w).trigger('click')
    expect(helpButton(w)).toBeUndefined()
    expect(count('wrong')).toBe(0)
    await plate(w, 4).trigger('click')
    await plate(w, 6).trigger('click')
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(w.findAll('.gm-col.shine').map((c) => c.attributes('data-plate'))).toEqual(['6']) // 6 works: the help points at the place where it is
  })

  it('"Neu anfangen" puts the prop back to its start; English and Spanish words; "less motion" is respected', async () => {
    const w = mountIt()
    await plate(w, 6).trigger('click')
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(here(w)).toBe('2')
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The building site from the side')
    expect(en.find('[data-way="far"]').attributes('aria-label')).toBe('prop stone farther from the block')
    expect(en.text()).toContain('up to here')
    expect(en.text()).toContain('Tries that failed: 0')
    en.unmount()
    const es = mountIt('es')
    expect(es.find('[data-plate="4"]').attributes('aria-label')).toBe('losa 4 de 9, contada desde el bloque')
    es.unmount()
    stillMotion()
    const s = mountIt()
    expect(s.find('.gm').classes()).toContain('still')
  })
})

// ================================================================ rollenregal
describe('Die Rolle im Regal (rollenregal)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameRollenregal, { props: { game: SHELF }, ...opts(locale) })
  const nook = (w: Wr, i: number) => w.find(`[data-nook="${i}"]`)
  const card = (w: Wr, k: number) => w.findAll('.gm-card')[k]!
  const dark = (w: Wr) => w.findAll('.gm-nook.dark').map((n) => Number(n.attributes('data-nook')))

  it('the goal is the two rolls of both rounds; the hint, the round, six niches with a name that says how the roll looks and where it lies, a clue card as a button for each of the two clues; no drawing; no help yet', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(2)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Sechs Rollen, zwei Hinweise. Tippe einen Hinweis an: Was nicht passt, wird dunkel.')
    expect(w.find('.gm-field').attributes('aria-label')).toBe('Die Bibliothek im Schloss. Im Regal liegen die Rollen in Nischen.')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('[data-nook]')).toHaveLength(6)
    expect(nook(w, 0).attributes('aria-label')).toBe('Rolle, neu, dick, mit Siegel, obere Reihe, erste von links')
    expect(nook(w, 1).attributes('aria-label')).toBe('Rolle, alt, dünn, ohne Siegel, obere Reihe, zweite von links')
    expect(nook(w, 5).attributes('aria-label')).toBe('Rolle, alt, dick, mit Siegel, untere Reihe, dritte von links')
    expect(w.findAll('.gm-seal')).toHaveLength(3)
    expect(w.findAll('button.gm-card')).toHaveLength(2)
    expect(card(w, 0).text()).toBe('Sie ist alt.')
    expect(card(w, 1).text()).toBe('Sie ist dünn.')
    expect(card(w, 0).attributes('aria-label')).toBe('Hinweis 1 von 2: Sie ist alt.')
    expect(dark(w)).toEqual([])
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('round 1: a tap on a clue card darkens the rolls that do not fit it (also with a pattern, and the name says so); a second tap lights them again', async () => {
    const w = mountIt()
    await card(w, 0).trigger('click') // old
    expect(card(w, 0).attributes('aria-pressed')).toBe('true')
    expect(dark(w)).toEqual([0, 3, 4])
    expect(w.findAll('.gm-shade')).toHaveLength(3)
    expect(nook(w, 0).attributes('aria-label')).toContain('passt nicht zu den Hinweisen')
    expect(nook(w, 1).attributes('aria-label')).not.toContain('passt nicht')
    await card(w, 1).trigger('click') // thin
    expect(dark(w)).toEqual([0, 2, 3, 4, 5])
    await card(w, 0).trigger('click') // old off, thin stays
    expect(card(w, 0).attributes('aria-pressed')).toBe('false')
    expect(dark(w)).toEqual([0, 2, 4, 5])
    await card(w, 1).trigger('click')
    expect(dark(w)).toEqual([])
    expect(count('tap')).toBe(4)
    expect(count('wrong')).toBe(0)
  })

  it('a roll that does not fit every clue wobbles: a cross, the low tone, "Das ist nicht die gesuchte Rolle. Sie passt nicht zu allen Hinweisen.", a mistake; the shelf stays as it was', async () => {
    const w = mountIt()
    await nook(w, 2).trigger('click') // old, thick: only the first clue fits
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Das ist nicht die gesuchte Rolle. Sie passt nicht zu allen Hinweisen.')
    expect(nook(w, 2).classes()).toContain('wobble')
    expect(w.find('.gm-mark').exists()).toBe(true)
    expect(w.findAll('[data-nook]')).toHaveLength(6)
    expect(useTaskProgress().parts.value).toBe(0)
    await tick(1400)
    expect(nook(w, 2).classes()).not.toContain('wobble')
    expect(w.find('.gm-mark').exists()).toBe(false)
    await nook(w, 2).trigger('click')
    expect(count('wrong')).toBe(2)
  })

  it('the roll that fits every clue: the bright tone, a tick, a part counted, it lies rolled up on the desk; after a moment round 2 (twelve niches, three clue cards that are no buttons, no tool)', async () => {
    const w = mountIt()
    await nook(w, 1).trigger('click')
    expect(count('right')).toBe(1)
    expect(w.text()).toContain('Das ist die gesuchte Rolle.')
    expect(nook(w, 1).classes()).toContain('found')
    expect(w.find('.gm-on-desk').exists()).toBe(true)
    expect(useTaskProgress().parts.value).toBe(1)
    expect(nook(w, 0).attributes('disabled')).toBeDefined()
    await tick(2700)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Zwölf Rollen, drei Hinweise. Jetzt musst du allein vergleichen.')
    expect(w.findAll('[data-nook]')).toHaveLength(12)
    expect(w.findAll('.gm-card')).toHaveLength(3)
    expect(w.findAll('button.gm-card')).toHaveLength(0)
    expect(w.findAll('.gm-card').map((c) => c.text())).toEqual(['Sie ist dünn.', 'Sie hat kein Siegel.', 'Sie liegt nicht in der obersten Reihe.'])
    expect(w.find('.gm-on-desk').exists()).toBe(false)
    expect(dark(w)).toEqual([])
    expect(nook(w, 5).attributes('aria-label')).toBe('Rolle, neu, dünn, ohne Siegel, mittlere Reihe, zweite von links')
  })

  it('round 2: the twin in the top row is wrong, the one in the middle row is right; the end with the verse (Ezra 5,11), stars by the mistakes, "Weiter"', async () => {
    const w = mountIt()
    await nook(w, 1).trigger('click')
    await tick(2700)
    await nook(w, 2).trigger('click') // the twin in the top row: it fits the first two clues but not the third
    expect(count('wrong')).toBe(1)
    await tick(1400)
    await nook(w, 0).trigger('click')
    expect(count('wrong')).toBe(2)
    await tick(1400)
    await nook(w, 5).trigger('click')
    expect(count('right')).toBe(2)
    expect(useTaskProgress().parts.value).toBe(2)
    await tick(2700)
    expect(w.text()).toContain('Wir sind Knechte des Gottes im Himmel und der Erde.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([shelfStars(2)])
    expect(shelfStars(2)).toBe(2)
    expect(problems()).toEqual([])
  })

  it('"Hilf mir" appears after fifteen seconds and applies one clue each time (the card shines, the rolls that do not fit go dark), at last the one roll that is left shines; it costs nothing', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Ein Hinweis gilt jetzt. Was nicht passt, wird dunkel.')
    expect(dark(w)).toEqual([0, 3, 4])
    expect(card(w, 0).classes()).toContain('shine')
    expect(helpButton(w)).toBeUndefined()
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(dark(w)).toEqual([0, 2, 3, 4, 5])
    expect(card(w, 1).classes()).toContain('shine')
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Eine Rolle leuchtet.')
    expect(w.findAll('.gm-nook.shine').map((n) => n.attributes('data-nook'))).toEqual(['1'])
    expect(count('wrong')).toBe(0)
  })

  it('round 2: "Hilf mir" works clue by clue too (6, 3 and 1 rolls stay light); "Neu anfangen" makes everything light again', async () => {
    const w = mountIt()
    await nook(w, 1).trigger('click')
    await tick(2700)
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(dark(w)).toHaveLength(6)
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(dark(w)).toHaveLength(9)
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(dark(w)).toHaveLength(11)
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(dark(w)).toEqual([])
  })

  it('the arrow keys go from niche to niche; English and Spanish words; "less motion" is respected', async () => {
    const w = mountIt()
    ;(nook(w, 0).element as HTMLElement).focus()
    await nook(w, 0).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(nook(w, 1).element)
    await nook(w, 1).trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(nook(w, 4).element)
    await nook(w, 4).trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(nook(w, 3).element)
    await nook(w, 3).trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(nook(w, 0).element)
    await nook(w, 0).trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(nook(w, 0).element)
    const en = mountIt('en')
    expect(en.find('[data-nook="1"]').attributes('aria-label')).toBe('roll, old, thin, no seal, top row, second from the left')
    expect(en.findAll('.gm-card').map((c) => c.text())).toEqual(['It is old.', 'It is thin.'])
    en.unmount()
    const es = mountIt('es')
    expect(es.find('[data-nook="1"]').attributes('aria-label')).toBe('rollo, antiguo, delgado, sin sello, fila de arriba, segundo desde la izquierda')
    expect(es.findAll('.gm-card').map((c) => c.text())).toEqual(['Es antiguo.', 'Es delgado.'])
    es.unmount()
    stillMotion()
    const s = mountIt()
    expect(s.find('.gm').classes()).toContain('still')
  })
})
