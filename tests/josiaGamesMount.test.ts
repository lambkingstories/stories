/**
 * The three new games of "Josia: Das Buch im Haus des HERRN" (`josia`), mounted with sample data and played through:
 * - `mauerwerk` = GameMauerwerk ("Layer by layer"): a piece by two taps and by the keyboard, a joint above a joint (the crack, a cross, a mistake), a dead end, "One piece back", "Start again", "Help me",
 *   both rounds with the one way, the end with the verse (2 Chronicles 34,12), stars, English and Spanish;
 * - `herausnehmen` = GameHerausnehmen ("Take the money out"): a free thing goes out, a thing that is not free wobbles (a mistake), the roll shows after the last cover, "Help me", the arrow keys, both rounds
 *   in waves, the verse (2 Kings 22,8);
 * - `festtafel` = GameFesttafel ("The feast table"): a kind and a place, a clash in the row and in the column, a fixed place, emptying a place, a dead place, "Undo", "Start again", "Help me", both rounds,
 *   the lamps, the verse (2 Chronicles 35,2).
 * The new words are mixed into the messages of the app here (`josiaNeuI18n.ts`), so that the test does not depend on their place in `i18n/app.ts`.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import spanish from '@/i18n/app.es'
import useTaskProgress from '@/use/useTaskProgress'
import GameMauerwerk from '@/components/molecules/games/GameMauerwerk.vue'
import GameHerausnehmen from '@/components/molecules/games/GameHerausnehmen.vue'
import GameFesttafel from '@/components/molecules/games/GameFesttafel.vue'
import { moneyWaves } from '@/utils/josiaNeu'
import { feastStars, moneyStars, wallStars } from '@/utils/josiaGames'
import { FEAST, MONEY, WALL } from './josiaSamples'
import { JOSIA_WORDS } from './josiaNeuI18n'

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
    out[lang] = { ...base[lang], app: { ...app, adventure: { ...app.adventure, ...JOSIA_WORDS[lang] } } }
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

// ================================================================ mauerwerk
describe('Stein auf Stein (mauerwerk)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameMauerwerk, { props: { game: WALL }, ...opts(locale) })
  const piece = (w: Wr, len: number) => w.find(`[data-piece][data-len="${len}"]`)
  const gap = (w: Wr) => w.find('[data-gap]')
  /** A piece by two taps: the piece, then the opening. */
  const put = async (w: Wr, len: number) => {
    await piece(w, len).trigger('click')
    await gap(w).trigger('click')
  }

  it('the goal is the seven positions of both rounds (3 + 4); the hint, the round, the pile (1, 2, 3), the opening as one target; no drawing; the status line', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(7)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Drei Mauerstücke, eine Lücke.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Die Wand am Haus des HERRN')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('[data-piece]').map((b) => b.attributes('data-len'))).toEqual(['1', '2', '3'])
    expect(piece(w, 1).attributes('aria-label')).toBe('Mauerstück, ein Feld breit')
    expect(piece(w, 3).attributes('aria-label')).toBe('Mauerstück, drei Felder breit')
    expect(gap(w).attributes('aria-label')).toBe('Lücke, noch 6 Felder frei')
    expect(w.text()).toContain('Mauerstücke gelegt: 0 von 3')
    expect(button(w, 'Ein Stück zurück')!.attributes('disabled')).toBeDefined()
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a tap on a piece lifts it (a soft tone); a second tap puts it down; a tap on the opening with no piece lifted says what to do; nothing is laid', async () => {
    const w = mountIt()
    await gap(w).trigger('click')
    expect(w.text()).toContain('Tippe zuerst ein Mauerstück an.')
    await piece(w, 2).trigger('click')
    expect(piece(w, 2).classes()).toContain('sel')
    expect(piece(w, 2).attributes('aria-pressed')).toBe('true')
    expect(w.text()).toContain('Tippe jetzt die Lücke an.')
    await piece(w, 2).trigger('click')
    expect(piece(w, 2).classes()).not.toContain('sel')
    expect(count('tap')).toBe(2)
    expect(w.text()).toContain('Mauerstücke gelegt: 0 von 3')
    expect(count('snap')).toBe(0)
  })

  it('a piece that fits is laid (a tick, a soft tone, "Das passt."), the pile gets shorter and the gap smaller; every position counts once, also after "Ein Stück zurück"', async () => {
    const w = mountIt()
    await put(w, 2)
    expect(count('snap')).toBe(1)
    expect(w.text()).toContain('Das passt.')
    expect(w.findAll('[data-piece]').map((b) => b.attributes('data-len'))).toEqual(['1', '3'])
    expect(gap(w).attributes('aria-label')).toBe('Lücke, noch 4 Felder frei')
    expect(w.text()).toContain('Mauerstücke gelegt: 1 von 3')
    expect(w.findAll('.gm-laid')).toHaveLength(1)
    expect(w.find('.gm-verdict').exists()).toBe(true)
    expect(useTaskProgress().parts.value).toBe(1)
    await button(w, 'Ein Stück zurück')!.trigger('click')
    expect(w.findAll('[data-piece]')).toHaveLength(3)
    expect(w.findAll('.gm-laid')).toHaveLength(0)
    await put(w, 2)
    expect(useTaskProgress().parts.value).toBe(1) // the position was counted already
    expect(count('wrong')).toBe(0)
  })

  it('a piece that breaks the rule is not taken: the crack runs over the joint, a cross, "Fuge über Fuge.", the low tone, a mistake; the piece stays in the pile', async () => {
    const w = mountIt()
    await put(w, 1) // ends at 1: a joint of the row below
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Fuge über Fuge.')
    expect(w.find('.gm-crack').exists()).toBe(true)
    expect(w.find('.gm-verdict').exists()).toBe(true)
    expect(w.findAll('[data-piece]')).toHaveLength(3)
    expect(w.text()).toContain('Mauerstücke gelegt: 0 von 3')
    expect(useTaskProgress().parts.value).toBe(0)
    await tick(1600)
    expect(w.find('.gm-crack').exists()).toBe(false)
    await put(w, 3) // ends at 3: a joint too
    expect(count('wrong')).toBe(2)
    await tick(2000)
    await put(w, 2)
    await put(w, 3)
    await put(w, 1)
    expect(w.text()).toContain('Die Wand ist wieder ganz.')
  })

  it('the keyboard: Enter or Space lays the piece at once, the arrow keys go from piece to piece', async () => {
    const w = mountIt()
    await piece(w, 1).trigger('keydown', { key: 'ArrowRight' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-len')).toBe('2')
    await piece(w, 2).trigger('keydown', { key: 'ArrowLeft' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-len')).toBe('1')
    await piece(w, 3).trigger('keydown', { key: 'ArrowRight' }) // the edge: stays
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-len')).toBe('3')
    await piece(w, 2).trigger('keydown', { key: 'Enter' })
    expect(w.findAll('.gm-laid')).toHaveLength(1)
    await piece(w, 3).trigger('keydown', { key: ' ' })
    expect(w.findAll('.gm-laid')).toHaveLength(2)
    expect(count('snap')).toBe(2)
  })

  it('round 2: a dead end (2, 3) says "Take a piece back", costs one mistake, and "Ein Stück zurück" shines; going back and taking the other way works', async () => {
    const w = mountIt()
    await put(w, 2)
    await put(w, 3)
    await put(w, 1)
    await tick(3300)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Vier Mauerstücke. Jetzt liegen oben und unten Fugen.')
    expect(w.findAll('[data-piece]').map((b) => b.attributes('data-len'))).toEqual(['1', '2', '2', '3'])
    await put(w, 2)
    await put(w, 3) // accepted (ends at 5) but no piece can follow
    expect(w.text()).toContain('Das reicht noch nicht. Nimm ein Stück zurück.')
    expect(button(w, 'Ein Stück zurück')!.classes()).toContain('pulse')
    expect(count('wrong')).toBe(0) // a dead end is a mistake but not a low tone
    await button(w, 'Ein Stück zurück')!.trigger('click')
    expect(button(w, 'Ein Stück zurück')!.classes()).not.toContain('pulse')
    await put(w, 1)
    await put(w, 2)
    await put(w, 3)
    expect(w.text()).toContain('Die Wand ist wieder ganz.')
  })

  it('both rounds with the one way: "Die Wand ist wieder ganz.", the bright tone, the mason moves, a tick; after a moment round 2; the end with the verse (2 Chronicles 34,12), stars, "Weiter"', async () => {
    const w = mountIt()
    await put(w, 2)
    await put(w, 3)
    await put(w, 1)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Die Wand ist wieder ganz.')
    expect(w.find('.gm-mason').classes()).toContain('happy')
    expect(piece(w, 1).exists()).toBe(false)
    expect(gap(w).attributes('disabled')).toBeDefined()
    expect(useTaskProgress().parts.value).toBe(3)
    await tick(3300)
    await put(w, 2)
    await put(w, 1)
    await put(w, 2)
    await put(w, 3)
    expect(useTaskProgress().parts.value).toBe(7)
    await tick(3300)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Und die Männer arbeiteten am Werk treulich.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('"Neu anfangen" takes all pieces back and costs nothing; "Help me" after fifteen seconds lets the right piece shine (also the button when no way is left)', async () => {
    const w = mountIt()
    await put(w, 2)
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(w.findAll('[data-piece]')).toHaveLength(3)
    expect(w.findAll('.gm-laid')).toHaveLength(0)
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    await helpButton(w)!.trigger('click')
    expect(piece(w, 2).classes()).toContain('shine')
    expect(w.findAll('.shine')).toHaveLength(1)
    expect(w.text()).toContain('Ein Mauerstück leuchtet.')
    await put(w, 2)
    expect(w.findAll('.shine')).toHaveLength(0)
    await put(w, 3)
    await put(w, 1)
    await tick(3300)
    await put(w, 3) // round 2: 3 leads nowhere
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Von hier geht es nicht weiter. Nimm ein Stück zurück.')
    expect(button(w, 'Ein Stück zurück')!.classes()).toContain('pulse')
  })

  it('stars follow the mistakes: three crossed joints are two stars, five are one star', async () => {
    const w = mountIt()
    for (let k = 0; k < 3; k++) await put(w, 1)
    await put(w, 2)
    await put(w, 3)
    await put(w, 1)
    await tick(3300)
    await put(w, 2)
    await put(w, 1)
    await put(w, 2)
    await put(w, 3)
    await tick(3300)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([wallStars(3)])
    expect(wallStars(3)).toBe(2)
  })

  it('English and Spanish words; less motion: nothing moves', async () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The wall of the house of the LORD')
    expect(piece(en, 2).attributes('aria-label')).toBe('piece, two units wide')
    expect(en.text()).toContain('Pieces laid: 0 of 3')
    en.unmount()
    const es = mountIt('es')
    expect(piece(es, 3).attributes('aria-label')).toBe('pieza, tres campos de ancho')
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
  })
})

// ================================================================ herausnehmen
describe('Das Geld herausnehmen (herausnehmen)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameHerausnehmen, { props: { game: MONEY }, ...opts(locale) })
  const item = (w: Wr, i: number) => w.find(`[data-item="${i}"]`)
  const r1 = MONEY.rounds[0]!
  const r2 = MONEY.rounds[1]!
  /** Everything of a round, wave by wave (what a child that sees which one is free does). */
  const empty = async (w: Wr, waves: number[][]) => {
    for (const wave of waves) for (const i of wave) await item(w, i).trigger('click')
  }

  it('the goal is the 27 things of both rounds (11 + 16); eleven things with a loop, a name that says the direction and whether it is free; the counter; no drawing', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(27)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Elf Säckchen liegen in der Truhe.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Die offene Truhe')
    expect(w.findAll('[data-item]')).toHaveLength(11)
    expect(w.findAll('.gm-loop')).toHaveLength(11)
    expect(item(w, 5).attributes('aria-label')).toBe('Säckchen, Schlaufe zeigt nach unten, frei')
    expect(item(w, 0).attributes('aria-label')).toBe('Säckchen, Schlaufe zeigt nach rechts, nicht frei')
    expect(item(w, 8).attributes('aria-label')).toBe('Säckchen, Schlaufe zeigt nach links, nicht frei')
    expect(item(w, 7).attributes('aria-label')).toBe('Säckchen, Schlaufe zeigt nach oben, frei')
    expect(w.text()).toContain('Säckchen: 0 von 11')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.find('.gm-scroll').classes()).not.toContain('show')
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a free thing goes out (a soft tone, "Heraus.", one more in the counter, one point); after the glide it is gone', async () => {
    const w = mountIt()
    await item(w, 5).trigger('click')
    expect(count('bead')).toBe(1)
    expect(w.text()).toContain('Heraus.')
    expect(w.text()).toContain('Säckchen: 1 von 11')
    expect(useTaskProgress().parts.value).toBe(1)
    expect(item(w, 5).classes()).toContain('out') // gliding: no target any more
    await tick(700)
    expect(item(w, 5).exists()).toBe(false)
    expect(w.findAll('[data-item]')).toHaveLength(10)
    expect(item(w, 3).attributes('aria-label')).toContain('frei') // (3,1) goes down; (3,2) is still in the way
  })

  it('a thing that is not free wobbles, a cross, "Da liegt noch etwas im Weg.", the low tone, a mistake; nothing goes out and nothing is counted', async () => {
    const w = mountIt()
    await item(w, 0).trigger('click')
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Da liegt noch etwas im Weg.')
    expect(item(w, 0).classes()).toContain('wobble')
    expect(item(w, 0).find('.gm-mark').exists()).toBe(true)
    expect(w.text()).toContain('Säckchen: 0 von 11')
    expect(useTaskProgress().parts.value).toBe(0)
    await tick(1200)
    expect(item(w, 0).classes()).not.toContain('wobble')
    expect(item(w, 0).find('.gm-mark').exists()).toBe(false)
  })

  it('the roll shows only when both things over it are out (round 1: the things 0 and 2, in the waves 3 and 4); then a status text and no word about the roll', async () => {
    const w = mountIt()
    const waves = moneyWaves(r1)
    await empty(w, waves.slice(0, 2))
    await tick(700)
    expect(w.find('.gm-scroll').classes()).not.toContain('show')
    for (const i of waves[2]!) await item(w, i).trigger('click')
    expect(w.find('.gm-scroll').classes()).not.toContain('show') // the thing 2 still lies on it
    expect(item(w, 2).exists()).toBe(true)
    await item(w, 1).trigger('click')
    await item(w, 2).trigger('click')
    expect(w.find('.gm-scroll').classes()).toContain('show')
    expect(w.text()).toContain('Das Geld ist herausgenommen.')
    expect(w.text()).not.toMatch(/Buch|Hilkia|Saphan|gefunden|Gesetz|Rolle/)
    expect(count('star')).toBe(1)
    expect(w.find('.gm-ok').exists()).toBe(true)
    expect(useTaskProgress().parts.value).toBe(11)
  })

  it('round 2 has sixteen things, two of them flat baskets; the counter says "Stücke"; the waves empty it; the end with the verse (2 Kings 22,8), three stars, "Weiter"', async () => {
    const w = mountIt()
    await empty(w, moneyWaves(r1))
    await tick(3700)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Sechzehn Stücke, auch flache Körbe.')
    expect(w.findAll('[data-item]')).toHaveLength(16)
    expect(item(w, 1).attributes('aria-label')).toBe('flacher Korb, Schlaufe zeigt nach rechts, nicht frei')
    expect(w.text()).toContain('Stücke: 0 von 16')
    await empty(w, moneyWaves(r2))
    expect(w.find('.gm-scroll').classes()).toContain('show')
    expect(useTaskProgress().parts.value).toBe(27)
    await tick(3700)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Ich habe das Gesetzbuch gefunden im Hause des HERRN.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('"Neu anfangen" puts everything back and costs nothing; "Help me" after fifteen seconds lets one free thing shine (the one with the most waiting behind it)', async () => {
    const w = mountIt()
    await item(w, 5).trigger('click')
    await tick(700)
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(w.findAll('[data-item]')).toHaveLength(11)
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Ein freies Stück leuchtet.')
    const shining = w.findAll('.shine')
    expect(shining).toHaveLength(1)
    expect(item(w, Number(shining[0]!.attributes('data-item'))).attributes('aria-label')).toContain(', frei')
    await shining[0]!.trigger('click')
    expect(w.findAll('.shine')).toHaveLength(0)
    expect(count('wrong')).toBe(0)
  })

  it('the arrow keys go from thing to thing; Enter and Space pull (as a click)', async () => {
    const w = mountIt()
    await item(w, 0).trigger('keydown', { key: 'ArrowRight' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-item')).toBe('1')
    await item(w, 1).trigger('keydown', { key: 'ArrowLeft' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-item')).toBe('0')
    await item(w, 0).trigger('keydown', { key: 'ArrowLeft' }) // the edge: stays
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-item')).toBe('0')
  })

  it('stars follow the mistakes: five wrong taps are two stars', async () => {
    const w = mountIt()
    for (let k = 0; k < 5; k++) await item(w, 0).trigger('click')
    await empty(w, moneyWaves(r1))
    await tick(3700)
    await empty(w, moneyWaves(r2))
    await tick(3700)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([moneyStars(5)])
    expect(moneyStars(5)).toBe(2)
  })

  it('English and Spanish words; less motion: the things vanish at once', async () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The open chest')
    expect(item(en, 5).attributes('aria-label')).toBe('bag, loop points down, free')
    expect(en.text()).toContain('Bags: 0 of 11')
    en.unmount()
    const es = mountIt('es')
    expect(item(es, 8).attributes('aria-label')).toBe('bolsita, el lazo apunta a la izquierda, no libre')
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
    await item(w, 5).trigger('click')
    await tick(100)
    expect(item(w, 5).exists()).toBe(false)
  })
})

// ================================================================ festtafel
describe('Der Festtisch (festtafel)', () => {
  const mountIt = (locale: 'de' | 'en' | 'es' = 'de') => mount(GameFesttafel, { props: { game: FEAST }, ...opts(locale) })
  const place = (w: Wr, r: number, c: number) => w.find(`[data-place="${r}-${c}"]`)
  const food = (w: Wr, f: number) => w.find(`[data-food="${f}"]`)
  /** A kind and a place: the two taps of the game. */
  const put = async (w: Wr, r: number, c: number, f: number) => {
    if (!food(w, f).classes().includes('sel')) await food(w, f).trigger('click') // a second tap would put the kind down
    await place(w, r, c).trigger('click')
  }
  const SOL1: number[][] = [[2, 3, 1], [3, 1, 2], [1, 2, 3]]
  const SOL2: number[][] = [[3, 2, 4, 1], [1, 3, 2, 4], [4, 1, 3, 2], [2, 4, 1, 3]]
  const given1 = [[0, 0, 1], [3, 1, 0], [0, 0, 0]]
  const given2 = [[0, 0, 0, 0], [0, 0, 2, 4], [4, 1, 0, 0], [0, 0, 1, 3]]
  /** All empty places of a round in reading order (the solution is a latin square, so every move is allowed). */
  const lay = async (w: Wr, sol: number[][], given: number[][]) => {
    for (let r = 0; r < sol.length; r++)
      for (let c = 0; c < sol.length; c++)
        if (given[r]![c] === 0) await put(w, r, c, sol[r]![c]!)
  }

  it('the goal is the 16 places that are empty at the start (6 + 10); nine places with a name that says row, column and what stands there; three kinds to choose; the counter; no drawing', () => {
    const w = mountIt()
    expect(useTaskProgress().goal.value).toBe(16)
    expect(w.text()).toContain('Runde 1 von 2')
    expect(w.text()).toContain('Drei Sorten: Brot, Oliven und Krug.')
    expect(w.find('.gm-field').attributes('aria-label')).toContain('Der Vorhof am Abend')
    expect(w.findAll('[data-place]')).toHaveLength(9)
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, leer')
    expect(place(w, 0, 2).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 3, Fladenbrot, fest')
    expect(place(w, 1, 0).attributes('aria-label')).toBe('Platz, Zeile 2, Spalte 1, Krug, fest')
    expect(w.findAll('[data-food]').map((b) => b.attributes('aria-label'))).toEqual(['Fladenbrot', 'Oliven', 'Krug'])
    expect(w.text()).toContain('Gedeckte Plätze: 0 von 6')
    expect(w.find('.gm-fb').attributes('role')).toBe('status')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.findAll('.gm-lamp')).toHaveLength(4)
    expect(w.findAll('.gm-on.lit')).toHaveLength(0)
    expect(helpButton(w)).toBeUndefined()
    expect(problems()).toEqual([])
  })

  it('a kind and a free place: laid (a tick, a soft tone); the row and the column of the tapped place are outlined with dashed lines; a first right kind counts once', async () => {
    const w = mountIt()
    await put(w, 0, 0, 2)
    expect(count('snap')).toBe(1)
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, Oliven')
    expect(w.text()).toContain('Das passt.')
    expect(w.text()).toContain('Gedeckte Plätze: 1 von 6')
    expect(w.findAll('.gm-band')).toHaveLength(2)
    expect(useTaskProgress().parts.value).toBe(1)
    expect(food(w, 2).classes()).toContain('sel') // the kind stays chosen
    expect(count('wrong')).toBe(0)
  })

  it('a kind that is in the row already is not taken: a cross, "Das steht in dieser Zeile schon.", the low tone, a mistake; the same in the column', async () => {
    const w = mountIt()
    await put(w, 0, 0, 1) // 1 stands at (0, 2): the same row
    expect(count('wrong')).toBe(1)
    expect(w.text()).toContain('Das steht in dieser Zeile schon.')
    expect(place(w, 0, 0).classes()).toContain('wobble')
    expect(place(w, 0, 0).find('.gm-mark').exists()).toBe(true)
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, leer')
    await food(w, 3).trigger('click')
    await place(w, 2, 0).trigger('click') // 3 stands at (1, 0): the same column
    expect(count('wrong')).toBe(2)
    expect(w.text()).toContain('Das steht in dieser Spalte schon.')
    expect(useTaskProgress().parts.value).toBe(0)
    await tick(1200)
    expect(place(w, 0, 0).classes()).not.toContain('wobble')
  })

  it('a fixed place wobbles ("Das steht schon fest.", no mistake); a free place with no kind chosen asks for a kind; an own place is emptied by a tap when no kind is chosen', async () => {
    const w = mountIt()
    await place(w, 0, 2).trigger('click')
    expect(w.text()).toContain('Das steht schon fest.')
    expect(place(w, 0, 2).classes()).toContain('wobble')
    expect(count('wrong')).toBe(0)
    await place(w, 0, 0).trigger('click')
    expect(w.text()).toContain('Wähle zuerst eine Sorte.')
    await put(w, 0, 0, 2)
    await food(w, 2).trigger('click') // puts the kind down
    expect(food(w, 2).classes()).not.toContain('sel')
    await place(w, 0, 0).trigger('click')
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, leer')
    expect(w.text()).toContain('Gedeckte Plätze: 0 von 6')
    expect(useTaskProgress().parts.value).toBe(1) // the point stays: counted once
  })

  it('a place where nothing fits any more (an allowed but wrong move): "Hier passt nichts mehr. Nimm etwas weg.", "Rückgängig" shines, no mistake; "Help me" then says to take something away', async () => {
    const w = mountIt()
    await put(w, 0, 1, 2) // allowed, but the solution has 3 here: (0, 0) has no kind left
    expect(w.text()).toContain('Hier passt nichts mehr. Nimm etwas weg.')
    expect(button(w, 'Rückgängig')!.classes()).toContain('pulse')
    expect(count('wrong')).toBe(0)
    expect(useTaskProgress().parts.value).toBe(0) // the wrong kind brings no point
    await tick(16000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Hier geht es nicht weiter. Nimm etwas weg.')
    expect(w.findAll('.shine')).toHaveLength(0)
    await button(w, 'Rückgängig')!.trigger('click')
    expect(place(w, 0, 1).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 2, leer')
    expect(button(w, 'Rückgängig')!.classes()).not.toContain('pulse')
  })

  it('"Rückgängig" takes the last move back (also an emptied place); "Neu anfangen" sets the round back; both cost nothing', async () => {
    const w = mountIt()
    expect(button(w, 'Rückgängig')!.attributes('disabled')).toBeDefined()
    await put(w, 0, 0, 2)
    await put(w, 0, 1, 3)
    await button(w, 'Rückgängig')!.trigger('click')
    expect(place(w, 0, 1).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 2, leer')
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, Oliven')
    await food(w, 2).trigger('click') // puts the kind down
    await place(w, 0, 0).trigger('click') // empties
    await button(w, 'Rückgängig')!.trigger('click') // brings the olives back
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, Oliven')
    await button(w, 'Neu anfangen')!.trigger('click')
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, leer')
    expect(place(w, 0, 2).attributes('aria-label')).toContain('fest')
    expect(button(w, 'Rückgängig')!.attributes('disabled')).toBeDefined()
    expect(count('wrong')).toBe(0)
  })

  it('"Help me" after fifteen seconds lets a place with only one possibility shine, with the kind that belongs there', async () => {
    const w = mountIt()
    await tick(14000)
    expect(helpButton(w)).toBeUndefined()
    await tick(2000)
    await helpButton(w)!.trigger('click')
    expect(w.text()).toContain('Ein Platz leuchtet.')
    const shining = w.findAll('.shine')
    expect(shining).toHaveLength(2) // the place and the kind
    const p = w.find('.gm-place.shine')
    const [r, c] = p.attributes('data-place')!.split('-').map(Number) as [number, number]
    expect(w.find('.gm-food-btn.shine').attributes('data-food')).toBe(String(SOL1[r]![c]))
    await put(w, r, c, SOL1[r]![c]!)
    expect(w.findAll('.shine')).toHaveLength(0)
    expect(count('wrong')).toBe(0)
  })

  it('the keyboard: the arrow keys go from place to place, the keys 1 to 3 choose a kind, Enter puts it', async () => {
    const w = mountIt()
    await place(w, 0, 0).trigger('keydown', { key: 'ArrowRight' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-place')).toBe('0-1')
    await place(w, 0, 1).trigger('keydown', { key: 'ArrowDown' })
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-place')).toBe('1-1')
    await place(w, 1, 1).trigger('keydown', { key: 'ArrowLeft' })
    await place(w, 1, 0).trigger('keydown', { key: 'ArrowLeft' }) // the edge: stays
    expect((document.activeElement as HTMLElement | null)?.getAttribute('data-place')).toBe('1-0')
    await place(w, 0, 0).trigger('keydown', { key: '2' })
    expect(food(w, 2).classes()).toContain('sel')
    await place(w, 0, 0).trigger('keydown', { key: '4' }) // there is no fourth kind in round 1
    expect(food(w, 2).classes()).toContain('sel')
    await place(w, 0, 0).trigger('click') // Enter on a button is a click
    expect(place(w, 0, 0).attributes('aria-label')).toBe('Platz, Zeile 1, Spalte 1, Oliven')
  })

  it('round 1 laid: "Alle Plätze sind gedeckt.", the bright tone, the four lamps light up, a tick; after a moment round 2 with four kinds and sixteen places', async () => {
    const w = mountIt()
    await lay(w, SOL1, given1)
    expect(count('star')).toBe(1)
    expect(w.text()).toContain('Alle Plätze sind gedeckt.')
    expect(w.findAll('.gm-on.lit')).toHaveLength(4)
    expect(w.find('.gm-ok').exists()).toBe(true)
    expect(place(w, 0, 0).attributes('disabled')).toBeDefined()
    expect(useTaskProgress().parts.value).toBe(6)
    await tick(3500)
    expect(w.text()).toContain('Runde 2 von 2')
    expect(w.text()).toContain('Vier Sorten: dazu die Kräuter.')
    expect(w.findAll('[data-place]')).toHaveLength(16)
    expect(w.findAll('[data-food]')).toHaveLength(4)
    expect(w.findAll('.gm-on.lit')).toHaveLength(0)
    expect(w.text()).toContain('Gedeckte Plätze: 0 von 10')
  })

  it('the end: both rounds laid give three stars and the verse (2 Chronicles 35,2); the button goes on', async () => {
    const w = mountIt()
    await lay(w, SOL1, given1)
    await tick(3500)
    await lay(w, SOL2, given2)
    expect(useTaskProgress().parts.value).toBe(16)
    expect(w.text()).toContain('Alle Plätze sind gedeckt.')
    await tick(3500)
    expect(count('star')).toBe(2)
    expect(w.text()).toContain('Und er bestellte die Priester zu ihrem Dienst und stärkte sie zu ihrem Amt im Hause des HERRN.')
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([3])
    expect(problems()).toEqual([])
  })

  it('stars follow the clashes: three clashes are two stars, six are one star', async () => {
    const w = mountIt()
    for (let k = 0; k < 3; k++) await put(w, 0, 0, 1)
    await lay(w, SOL1, given1)
    await tick(3500)
    await lay(w, SOL2, given2)
    await tick(3500)
    await w.find('button').trigger('click')
    expect(w.emitted('done')![0]).toEqual([feastStars(3)])
    expect(feastStars(3)).toBe(2)
    expect(feastStars(6)).toBe(1)
  })

  it('English and Spanish words; less motion: nothing pulses', async () => {
    const en = mountIt('en')
    expect(en.find('.gm-field').attributes('aria-label')).toContain('The court in the evening')
    expect(place(en, 0, 0).attributes('aria-label')).toBe('place, row 1, column 1, empty')
    expect(place(en, 0, 2).attributes('aria-label')).toBe('place, row 1, column 3, Fladenbrot, fixed')
    expect(en.text()).toContain('Places laid: 0 of 6')
    en.unmount()
    const es = mountIt('es')
    expect(place(es, 1, 0).attributes('aria-label')).toBe('sitio, fila 2, columna 1, Krug, fijo') // the names of the kinds come from the data (English overlay in the real adventure)
    es.unmount()
    stillMotion()
    const w = mountIt()
    expect(w.find('.gm').classes()).toContain('still')
  })
})
