/**
 * The two new games of "Hiob: Mein Auge hat dich gesehen" (`hiob`), mounted with sample data and played through:
 * - `umfuellen` = GameUmfuellen ("Jugs for the meal"): select a jug, fill it at the well, empty it into the trough, pour it into the other jug, a tap that changes nothing ("Da passiert nichts.", no move),
 *   "One step back", "Start again", "Help me", the arrow keys, both rounds with the shortest ways, the end with the verse (Job 1,4), stars (the moves of the last try count), English and Spanish;
 * - `brotturm` = GameBrotturm ("The stack of bread for the guests"): a tap on a loaf turns it with the loaves above it, a tap on the top loaf changes nothing, the ticks from the bottom up (also when a loaf is laid wrong again),
 *   "One step back", "Start again", "Help me", the arrow keys, both rounds with the shortest ways, the end with the verse (Job 42,11), stars, English and Spanish.
 * The new words are mixed into the messages of the app here (`hiobNeuI18n.ts`), so that the test does not depend on their place in `i18n/app.ts`.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import spanish from '@/i18n/app.es'
import useTaskProgress from '@/use/useTaskProgress'
import GameUmfuellen from '@/components/molecules/games/GameUmfuellen.vue'
import GameBrotturm from '@/components/molecules/games/GameBrotturm.vue'
import { breadFlip, breadSolve, decantSolve } from '@/utils/hiobNeu'
import type { DecantMove } from '@/utils/hiobNeu'
import { breadStars, decantStars } from '@/utils/hiobGames'
import { BREAD, DECANT } from './hiobSamples'
import { HIOB_WORDS } from './hiobNeuI18n'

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
    out[lang] = { ...base[lang], app: { ...app, adventure: { ...app.adventure, ...HIOB_WORDS[lang] } } }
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

// ================================================================ umfuellen
describe('Krüge für das Mahl (umfuellen)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameUmfuellen, { props: { game: DECANT }, ...opts(locale) })
  const col = (w: Wr, c: 'well' | 'small' | 'big' | 'trough') => w.find(`[data-col="${c}"]`)
  const JUG = { 0: 'small', 1: 'big' } as const
  /** One move of the shortest way as taps. */
  const doMove = async (w: Wr, m: DecantMove) => {
    if (m.kind === 'fill') {
      await col(w, JUG[m.jug]).trigger('click')
      await col(w, 'well').trigger('click')
    } else if (m.kind === 'empty') {
      await col(w, JUG[m.jug]).trigger('click')
      await col(w, 'trough').trigger('click')
    } else {
      await col(w, JUG[m.from]).trigger('click')
      await col(w, JUG[m.to]).trigger('click')
    }
  }
  const play = async (w: Wr, round: 0 | 1) => {
    const r = DECANT.rounds[round]!
    for (const m of decantSolve([0, 0], r.caps, r.target)!) await doMove(w, m)
  }
  const fullCups = (w: Wr) => w.findAll('img[src*="becher-voll"]').length

  it('the goal is the two rings; the hint, the round, four columns that name what stands there, eight cups (3 + 5), the ring; no drawing; the status line; no help yet', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(2)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Zwei Krüge, ein goldener Ring.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Der Hof.')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('.gm-col')).toHaveLength(4)
    expect(w.findAll('.gm-name').map((n) => n.text())).toEqual(['Brunnen', 'Klein', 'Groß', 'Trog'])
    expect(col(w, 'well').attributes('aria-label')).toBe('Brunnen: Krug füllen')
    expect(col(w, 'trough').attributes('aria-label')).toBe('Trog: Krug leeren')
    expect(col(w, 'small').attributes('aria-label')).toBe('Krug, klein, 0 von 3 Bechern gefüllt')
    expect(col(w, 'big').attributes('aria-label')).toBe('Krug, groß, 0 von 5 Bechern gefüllt. Ziel im großen Krug: 2 Becher')
    expect(w.findAll('.gm-cup')).toHaveLength(8)
    expect(w.findAll('.gm-ring')).toHaveLength(1)
    expect(fullCups(w)).toBe(0)
    expect(w.text()).toContain('Im großen Krug: 0 von 5 Bechern')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a tap on a jug selects it (a dashed ring, a soft tone, a line that says where to tap); a second tap on it puts it down; the well or the trough without a jug says "Tippe zuerst einen Krug an."', async () => {
    const w = mountIt()
    await col(w, 'well').trigger('click')
    expect(w.text()).toContain('Tippe zuerst einen Krug an.')
    await col(w, 'big').trigger('click')
    expect(col(w, 'big').classes()).toContain('sel')
    expect(col(w, 'big').attributes('aria-pressed')).toBe('true')
    expect(w.find('.gm-jug.up').exists()).toBe(true)
    expect(w.text()).toContain('Der Krug ist ausgewählt.')
    await col(w, 'big').trigger('click')
    expect(col(w, 'big').classes()).not.toContain('sel')
    expect(w.find('.gm-jug.up').exists()).toBe(false)
    expect(count('tap')).toBe(3)
    expect(count('bead')).toBe(0)
  })

  it('fill at the well, pour into the other jug, empty into the trough: the full cups follow the water, the label says it, a soft tone', async () => {
    const w = mountIt()
    await col(w, 'big').trigger('click')
    await col(w, 'well').trigger('click')
    expect(fullCups(w)).toBe(5)
    expect(col(w, 'big').attributes('aria-label')).toContain('5 von 5 Bechern gefüllt')
    expect(count('bead')).toBe(1)
    await col(w, 'big').trigger('click')
    await col(w, 'small').trigger('click') // pour: the small jug is full (3), 2 stay
    expect(col(w, 'small').attributes('aria-label')).toBe('Krug, klein, 3 von 3 Bechern gefüllt')
    expect(col(w, 'big').attributes('aria-label')).toContain('2 von 5 Bechern gefüllt')
    expect(fullCups(w)).toBe(5) // nothing is lost: 3 + 2
    expect(count('bead')).toBe(2)
  })

  it('a move that changes nothing wobbles the column, says "Da passiert nichts.", is no move (nothing to take back) and no mistake', async () => {
    const w = mountIt()
    await col(w, 'big').trigger('click')
    await col(w, 'trough').trigger('click') // the big jug is empty already
    expect(w.text()).toContain('Da passiert nichts.')
    expect(col(w, 'big').classes()).toContain('wobble')
    expect(col(w, 'big').classes()).not.toContain('sel')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(w.find('.gm-mark').exists()).toBe(false) // no cross: it is no mistake
    expect(fullCups(w)).toBe(0)
    await col(w, 'small').trigger('click')
    await col(w, 'big').trigger('click') // pour from an empty jug
    expect(w.text()).toContain('Da passiert nichts.')
    expect(count('bead')).toBe(0)
    await tick(1300)
    expect(col(w, 'big').classes()).not.toContain('wobble')
  })

  it('"Einen Zug zurück" takes the last move back; "Neu anfangen" starts the round again; both cost nothing', async () => {
    const w = mountIt()
    await doMove(w, { kind: 'fill', jug: 1 })
    await doMove(w, { kind: 'fill', jug: 0 })
    expect(col(w, 'small').attributes('aria-label')).toContain('3 von 3')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeUndefined()
    await button(w, 'Einen Zug zurück')!.trigger('click')
    expect(col(w, 'big').attributes('aria-label')).toContain('5 von 5 Bechern gefüllt')
    expect(col(w, 'small').attributes('aria-label')).toContain('0 von 3')
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(fullCups(w)).toBe(0)
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(count('wrong')).toBe(0)
  })

  it('round 1 with the shortest way: "Das passt. Das Wasser reicht genau bis zum Ring.", the bright tone, the glow; after a moment round 2; the end with the verse (Job 1,4), three stars, "Weiter"', async () => {
    const w = mountIt()
    await play(w, 0)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Das passt. Das Wasser reicht genau bis zum Ring.')
    expect(w.find('.gm-glow').exists()).toBe(true)
    expect(w.find('.gm-ring').classes()).toContain('on')
    expect(useTaskProgress().parts.value).toBe(1)
    expect(col(w, 'big').attributes('disabled')).toBeDefined()
    await tick(3500)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Dieselben Krüge, der Ring sitzt höher.')
    expect(fullCups(w)).toBe(0)
    expect(col(w, 'big').attributes('aria-label')).toContain('Ziel im großen Krug: 4 Becher')
    await play(w, 1)
    expect(useTaskProgress().parts.value).toBe(2)
    await tick(3500)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Und seine Söhne gingen und machten ein Mahl, ein jeglicher in seinem Hause auf seinen Tag.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('the stars follow the moves of the LAST try: 10 extra moves in round 1 and then "Neu anfangen" cost nothing; 10 extra moves without it give two stars', async () => {
    // a wander of ten moves (fill and empty the small jug five times), then start again, then the shortest way: no extra move counts
    let w = mountIt()
    for (let i = 0; i < 5; i++) {
      await doMove(w, { kind: 'fill', jug: 0 })
      await doMove(w, { kind: 'empty', jug: 0 })
    }
    await button(w, 'Neu anfangen')!.trigger('click')
    await play(w, 0)
    await tick(3500)
    await play(w, 1)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    w.unmount()
    // the same wander and then the shortest way: 12 moves instead of 2 = 10 extra moves = two stars
    w = mountIt()
    for (let i = 0; i < 5; i++) {
      await doMove(w, { kind: 'fill', jug: 0 })
      await doMove(w, { kind: 'empty', jug: 0 })
    }
    await play(w, 0)
    await tick(3500)
    await play(w, 1)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([decantStars(10)])
    expect(decantStars(10)).toBe(2)
    expect(count('wrong')).toBe(0)
  })

  it('"Hilf mir" appears after fifteen seconds without a tap and lets the column shine that is to be tapped next (first the jug, then the well, the trough or the other jug); it costs nothing', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    expect(helpButton(w)).toBeDefined()
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Etwas leuchtet.')
    expect(w.findAll('.gm-col.shine')).toHaveLength(1)
    expect(col(w, 'big').classes()).toContain('shine') // the first move: fill the big jug
    await col(w, 'big').trigger('click')
    expect(helpButton(w)).toBeUndefined() // a tap starts the count again
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(col(w, 'well').classes()).toContain('shine') // the jug is selected: where it goes
    expect(col(w, 'big').classes()).not.toContain('shine')
    await col(w, 'well').trigger('click')
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(col(w, 'big').classes()).toContain('shine') // next: big to small
    await col(w, 'big').trigger('click')
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(col(w, 'small').classes()).toContain('shine')
    expect(count('wrong')).toBe(0)
  })

  it('the arrow keys go from column to column; the names are text; the pictures take no taps', async () => {
    const w = mountIt()
    ;(col(w, 'well').element as HTMLElement).focus()
    await col(w, 'well').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(col(w, 'small').element)
    await col(w, 'small').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(col(w, 'big').element)
    await col(w, 'big').trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(col(w, 'small').element)
    expect(w.findAll('button')).toHaveLength(4 + 2) // the four columns, "Einen Zug zurück" and "Neu anfangen": cups, jugs, ring and marks are no buttons
  })

  it('English and Spanish words; "less motion" is respected', () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The yard.')
    expect(en.find('[data-col="big"]').attributes('aria-label')).toBe('jug, big, 0 of 5 cups full. Goal in the big jug: 2 cups')
    expect(en.text()).toContain('Two jugs, one golden ring.'.replace('Two jugs, one golden ring.', 'In the big jug: 0 of 5 cups'))
    en.unmount()
    const es = mountIt('es')
    expect(es.find('[data-col="well"]').attributes('aria-label')).toBe('pozo: llenar la jarra')
    expect(es.find('[data-col="small"]').attributes('aria-label')).toBe('jarra, pequeña, 0 de 3 vasos llenos')
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
  })
})

// ================================================================ brotturm
describe('Der Brotstapel für die Gäste (brotturm)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameBrotturm, { props: { game: BREAD }, ...opts(locale) })
  const row = (w: Wr, i: number) => w.find(`[data-row="${i}"]`)
  const play = async (w: Wr, round: 0 | 1) => {
    for (const k of breadSolve(BREAD.rounds[round]!.stack)!) await row(w, k - 1).trigger('click')
  }

  it('the goal is the nine loaves of both rounds (4 + 5); the hint, the round, four rows that name the loaf, four loaves, the board and the paddle; no drawing; the status line; no help yet', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(9)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Vier Brote.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Die Tafel im Hof.')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('.gm-row')).toHaveLength(4)
    expect(w.findAll('.gm-loaf')).toHaveLength(4)
    expect(w.findAll('.gm-board')).toHaveLength(1)
    expect(w.findAll('.gm-paddle')).toHaveLength(1)
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 4 von 4, Platz 1 von oben')
    expect(row(w, 3).attributes('aria-label')).toBe('Fladenbrot, Größe 3 von 4, Platz 4 von oben')
    expect(w.text()).toContain('Brote am richtigen Platz: 0 von 4')
    expect(w.findAll('.gm-tick')).toHaveLength(0)
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a tap on the top loaf changes nothing: "Da passiert nichts.", the row wobbles, no turn to take back, no tone of a turn', async () => {
    const w = mountIt()
    await row(w, 0).trigger('click')
    expect(w.text()).toContain('Da passiert nichts.')
    expect(row(w, 0).classes()).toContain('wobble')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(count('flip')).toBe(0)
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 4 von 4, Platz 1 von oben')
    await tick(800)
    expect(row(w, 0).classes()).not.toContain('wobble')
  })

  it('a tap on a loaf turns it with the loaves above it: the labels follow, the paddle moves under the row and comes back, the tone `flip`', async () => {
    const w = mountIt()
    await row(w, 3).trigger('click') // all four turned: (4, 2, 1, 3) -> (3, 1, 2, 4)
    expect(count('flip')).toBe(1)
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 3 von 4, Platz 1 von oben')
    expect(row(w, 3).attributes('aria-label')).toContain('Größe 4 von 4, Platz 4 von oben, liegt richtig')
    expect(w.find('.gm-paddle').classes()).toContain('at')
    await tick(1000)
    expect(w.find('.gm-paddle').classes()).not.toContain('at')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeUndefined()
  })

  it('a loaf at its final place gets a tick and a soft tone, from the bottom up; when a later turn lays it wrong again the tick goes without a tone; a loaf counts once for the goal', async () => {
    const w = mountIt()
    await row(w, 3).trigger('click') // (3,1,2,4): the biggest is down
    expect(w.findAll('.gm-tick')).toHaveLength(1)
    expect(row(w, 3).classes()).toContain('ok')
    expect(count('snap')).toBe(1)
    expect(w.text()).toContain('Brote am richtigen Platz: 1 von 4')
    expect(useTaskProgress().parts.value).toBe(1)
    await row(w, 3).trigger('click') // turned wrong again: (4,2,1,3)
    expect(w.findAll('.gm-tick')).toHaveLength(0)
    expect(count('snap')).toBe(1)
    expect(useTaskProgress().parts.value).toBe(1)
    await row(w, 3).trigger('click') // and right again: no second count
    expect(w.findAll('.gm-tick')).toHaveLength(1)
    expect(useTaskProgress().parts.value).toBe(1)
  })

  it('"Einen Zug zurück" takes the last turn back; "Neu anfangen" starts the round again; both cost nothing', async () => {
    const w = mountIt()
    await row(w, 3).trigger('click')
    await row(w, 2).trigger('click')
    await button(w, 'Einen Zug zurück')!.trigger('click')
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 3 von 4, Platz 1 von oben')
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 4 von 4, Platz 1 von oben')
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeDefined()
    expect(w.findAll('.gm-tick')).toHaveLength(0)
  })

  it('both rounds with the shortest ways: "Der Brotstapel ist fertig.", the bright tone, the board is pushed forward; after a moment round 2; the end with the verse (Job 42,11), three stars, "Weiter"', async () => {
    const w = mountIt()
    await play(w, 0)
    expect(count('flip')).toBe(3)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Der Brotstapel ist fertig.')
    expect(w.find('.gm-box').classes()).toContain('pushed')
    expect(w.findAll('.gm-tick')).toHaveLength(4)
    expect(useTaskProgress().parts.value).toBe(4)
    expect(row(w, 3).attributes('disabled')).toBeDefined()
    await tick(3500)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Fünf Brote.')
    expect(w.findAll('.gm-loaf')).toHaveLength(5)
    expect(row(w, 0).attributes('aria-label')).toBe('Fladenbrot, Größe 3 von 5, Platz 1 von oben')
    await play(w, 1)
    expect(useTaskProgress().parts.value).toBe(9)
    await tick(3500)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Und es kamen zu ihm alle seine Brüder und alle seine Schwestern und alle, die ihn vormals kannten, und aßen mit ihm in seinem Hause.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('the stars follow the turns of the LAST try: 14 extra turns in round 1 give one star, "Neu anfangen" before the shortest way gives three', async () => {
    let w = mountIt()
    for (let i = 0; i < 14; i++) await row(w, 1).trigger('click') // two loaves turned back and forth: 14 turns that change something
    expect(button(w, 'Einen Zug zurück')!.attributes('disabled')).toBeUndefined()
    await play(w, 0)
    await tick(3500)
    await play(w, 1)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([breadStars(14)])
    expect(breadStars(14)).toBe(1)
    w.unmount()
    w = mountIt()
    for (let i = 0; i < 14; i++) await row(w, 1).trigger('click')
    await button(w, 'Neu anfangen')!.trigger('click')
    await play(w, 0)
    await tick(3500)
    await play(w, 1)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
  })

  it('"Hilf mir" appears after fifteen seconds without a tap and lets the loaf shine that is to be tapped next (the first turn of the shortest way); it costs nothing', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    expect(helpButton(w)).toBeDefined()
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Ein Brot leuchtet.')
    expect(w.findAll('.gm-row.shine')).toHaveLength(1)
    expect(row(w, 3).classes()).toContain('shine') // place 4 first: the whole stack
    await row(w, 3).trigger('click')
    expect(helpButton(w)).toBeUndefined() // a tap starts the count again
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(row(w, 2).classes()).toContain('shine') // place 3
    expect(count('wrong')).toBe(0)
  })

  it('the arrow keys go from loaf to loaf; the rows are the only targets (the pictures and the paddle take no taps)', async () => {
    const w = mountIt()
    ;(row(w, 0).element as HTMLElement).focus()
    await row(w, 0).trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row(w, 1).element)
    await row(w, 1).trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(row(w, 2).element)
    await row(w, 2).trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(row(w, 1).element)
    expect(w.findAll('button')).toHaveLength(4 + 2) // the four rows, "Einen Zug zurück" and "Neu anfangen"
    // the stack after a turn still has four rows, one tap target per loaf
    await row(w, 3).trigger('click')
    expect(w.findAll('.gm-row')).toHaveLength(4)
    expect(breadFlip([4, 2, 1, 3], 4)).toEqual([3, 1, 2, 4])
  })

  it('English and Spanish words; "less motion" is respected', () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The table in the yard.')
    expect(en.find('[data-row="0"]').attributes('aria-label')).toBe('flatbread, size 4 of 4, place 1 from the top')
    expect(en.text()).toContain('Loaves in the right place: 0 of 4')
    en.unmount()
    const es = mountIt('es')
    expect(es.find('[data-row="0"]').attributes('aria-label')).toBe('pan plano, tamaño 4 de 4, puesto 1 desde arriba')
    expect(es.text()).toContain('Panes en su sitio: 0 de 4')
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
  })
})
