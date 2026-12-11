/**
 * Bible bingo alone against Lamby (8 Dec 2026): "Against Lamby" on the title screen, the phone calls the names, no time pressure, only called
 * people can be ticked, Lamby has her own card, winner screen (you / Lamby / tie), and the winner screen of the table game.
 */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'
import { resetTokens } from '@/use/useFamilyTokens'
import useLambi from '@/use/useLambi'
import useLambiPlayer, { LAMBI_GAME_ROUTES, lambiRouteChanged } from '@/use/useLambiPlayer'
import useGameWins from '@/use/useGameWins'
import voice from '@/data/lambiVoice.json'
import { PLAY_MORE } from '@/data/lambiPlay'
import { BINGO_CELLS, BINGO_LINES, SOLO_CALM_MS, SOLO_NEXT_MS, SOLO_SHOUT_MS, hasBingo, overlooks, parseBingoSnap, soloResult } from '@/utils/bibleBingo'
import { WHO_PEOPLE } from '@/data/whoAmI'

const premium = vi.hoisted(() => ({ locked: false }))
vi.mock('@/use/useSfx', () => ({ default: () => ({ play: vi.fn(), tap: vi.fn() }) }))
vi.mock('@/use/useMusic', () => ({ default: () => ({ playFamily: vi.fn(), playGame: vi.fn(), stop: vi.fn() }) }))
vi.mock('@/use/usePremium', () => ({
  get PREMIUM_TEASER() {
    return premium.locked
  },
  hasFeature: () => !premium.locked,
  showUpsell: vi.fn()
}))
vi.mock('vue-router', async (orig) => ({
  ...(await orig<typeof import('vue-router')>()),
  useRoute: () => ({ params: {}, query: {}, name: 'app-family-bingo' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), resolve: () => ({ path: '/app/familien-spiele' }), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn(), options: { history: { state: {} } } })
}))
vi.stubGlobal('APP_VERSION', 'test')
Element.prototype.scrollIntoView = vi.fn()
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: withGameTexts(messages as never) as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { RouterLink: true } }, attachTo: document.body }

type Vm = { phase: string; herLevel: string; order: number[]; step: number; card: number[]; marked: boolean[]; herCard: number[]; herMarked: boolean[]; callNow: () => void }

async function open() {
  const { default: View } = await import('@/views/app/AppFamilyBingoView.vue')
  const w = mount(View, opts)
  await flushPromises()
  return w
}
const vm = (w: VueWrapper) => w.vm as unknown as Vm
const mine = (w: VueWrapper) => w.findAll('.fb-solo-grid .bg-cell')
const button = (w: VueWrapper, text: string) => w.findAll('.fam-btn').find((b) => b.text() === text)

/** A round against her with cards and an order that are fixed: the child's card holds the people 0-15, hers 10-25. */
async function solo(order?: number[]) {
  const w = await open()
  await w.get('[data-test="bingo-vs-lambi"]').trigger('click')
  const v = vm(w)
  v.card = Array.from({ length: 16 }, (_, i) => i)
  v.herCard = Array.from({ length: 16 }, (_, i) => i + 10)
  v.order = order ?? Array.from({ length: WHO_PEOPLE.length }, (_, i) => i)
  // the first person is called again, with these cards
  v.callNow()
  await flushPromises()
  return w
}
/** The child ticks the person called, if it has it. */
async function tickCalled(w: VueWrapper) {
  const v = vm(w)
  const p = v.card.indexOf(v.order[v.step]!)
  if (p >= 0 && !v.marked[p]) await mine(w)[p]!.trigger('click')
}
const wait = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}

beforeEach(() => {
  premium.locked = false
  localStorage.clear()
  resetTokens()
  useLambi().setEnabled(true)
  useLambiPlayer().reset()
  useLambiPlayer().setLevel('strong')
  useGameWins().reset()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('the pure parts of the round against Lamby', () => {
  it('she overlooks a person now and then on the easy level, never on the strong one', () => {
    expect(overlooks(1, () => 0)).toBe(false)
    expect(overlooks(0, () => 0.29)).toBe(true)
    expect(overlooks(0, () => 0.31)).toBe(false)
    expect(soloResult(true, true)).toBe('tie')
    expect(soloResult(true, false)).toBe('child')
    expect(soloResult(false, true)).toBe('lambi')
  })
  it('a kept round against her has her card, else it is thrown away', () => {
    const card = Array.from({ length: BINGO_CELLS }, (_, i) => i)
    const ticks = card.map(() => false)
    const snap = { way: 'solo', level: 'name', phase: 'solo', card, marked: ticks, order: WHO_PEOPLE.map((_, i) => i), step: 2, hintN: 1, revealed: true, code: '', startedAt: 0, her: card, herMarked: ticks }
    expect(parseBingoSnap(snap)).toEqual(snap)
    expect(parseBingoSnap({ ...snap, her: undefined })).toBeNull()
    expect(parseBingoSnap({ ...snap, way: 'table' })).toBeNull()
  })
  it('"Bingo!" has a recording in German and English', () => {
    for (const lang of ['de', 'en'] as const) expect((voice as Record<string, Record<string, string>>)[lang]![PLAY_MORE.bingo[lang]]).toBeTruthy()
  })
})

describe('"Against Lamby" on the title screen', () => {
  it('is there next to "Play", and one tap starts a round with two cards', async () => {
    const w = await open()
    expect(w.find('.fam-start-play').exists()).toBe(true)
    expect(w.get('[data-test="bingo-vs-lambi"]').text()).toBe('Gegen Lamby')
    await w.get('[data-test="bingo-vs-lambi"]').trigger('click')
    expect(mine(w)).toHaveLength(16)
    expect(w.findAll('[data-test="bingo-her"] .bg-cell.is-readonly')).toHaveLength(16)
    const chips = w.findAll('.fam-bar-chip')
    expect(chips).toHaveLength(2)
    expect(chips[1]!.text()).toContain('Lamby')
    expect(w.find('.fb-solo-name').text()).toBe(WHO_PEOPLE[vm(w).order[0]!]!.name.de)
    // her voice stays off until the child switches it on
    expect(w.get('[data-test="lambi-sound"]').attributes('aria-pressed')).toBe('false')
    w.unmount()
  })
  it('is not there when she is switched off, when the parents do not let her play, or without Plus', async () => {
    useLambi().setEnabled(false)
    let w = await open()
    expect(w.find('[data-test="bingo-vs-lambi"]').exists()).toBe(false)
    w.unmount()
    useLambi().setEnabled(true)
    useLambiPlayer().setAllowed(false)
    w = await open()
    expect(w.find('[data-test="bingo-vs-lambi"]').exists()).toBe(false)
    w.unmount()
    useLambiPlayer().setAllowed(true)
    premium.locked = true
    w = await open()
    expect(w.find('[data-test="bingo-vs-lambi"]').exists()).toBe(false)
    expect(w.find('.fb-lock').exists()).toBe(true)
    w.unmount()
  })
})

describe('the calls: no time pressure, only called people', () => {
  it('waits while the person is on the card, goes on a moment after the tick', async () => {
    const w = await solo()
    // person 0 is on the child's card: nothing happens by itself
    await wait(60000)
    expect(vm(w).step).toBe(0)
    await tickCalled(w)
    expect(mine(w)[0]!.attributes('aria-pressed')).toBe('true')
    await wait(SOLO_NEXT_MS + 50)
    expect(vm(w).step).toBe(1)
    // "Next person" passes at once; the person can still be ticked later
    await button(w, 'Nächste Person')!.trigger('click')
    expect(vm(w).step).toBe(2)
    await mine(w)[1]!.trigger('click')
    expect(vm(w).marked[1]).toBe(true)
    w.unmount()
  })
  it('a person that is not on the card makes way calmly by itself', async () => {
    const w = await solo([25, 24, ...Array.from({ length: 24 }, (_, i) => i)])
    await wait(SOLO_CALM_MS - 100)
    expect(vm(w).step).toBe(0)
    await wait(200)
    expect(vm(w).step).toBe(1)
    w.unmount()
  })
  it('a person that was not called cannot be ticked, and the word of the game says why', async () => {
    const w = await solo()
    await mine(w)[9]!.trigger('click')
    expect(vm(w).marked[9]).toBe(false)
    expect(w.find('.fb-solo-toast[role="alert"]').text()).toBe('Das stimmt noch nicht. Es zählen nur genannte Personen.')
    await wait(2700)
    expect(w.find('.fb-solo-toast').exists()).toBe(false)
    w.unmount()
  })
  it('Lamby ticks her own card a moment after the call', async () => {
    const w = await solo([12, ...Array.from({ length: 26 }, (_, i) => i).filter((i) => i !== 12)])
    expect(vm(w).herMarked.filter(Boolean)).toHaveLength(0)
    await wait(1300)
    expect(vm(w).herMarked[2]).toBe(true)
    expect(w.findAll('.fam-bar-score')[1]!.text()).toBe('1')
    w.unmount()
  })
  it('leaving keeps the round and "Continue" gives both cards back; nothing runs on the title screen', async () => {
    const w = await solo()
    await tickCalled(w)
    await w.find('.fam-bar-btn').trigger('click')
    await w.find('.fam-bar-end').trigger('click')
    await flushPromises()
    await wait(30000)
    expect(vm(w).phase).toBe('start')
    expect(w.find('.fam-start-info').text()).toContain('Gegen Lamby')
    await w.find('.fam-start-resume').trigger('click')
    expect(vm(w).phase).toBe('solo')
    expect(vm(w).marked[0]).toBe(true)
    expect(vm(w).herCard).toHaveLength(16)
    w.unmount()
  })
})

describe('the end: you, Lamby or a tie', () => {
  it('the child has the first line: "Bingo!", winner screen, statistics, and "Again" begins a new round', async () => {
    const w = await solo()
    for (let i = 0; i < 4; i++) {
      await tickCalled(w)
      if (i < 3) await button(w, 'Nächste Person')!.trigger('click')
    }
    // with a line nothing moves on by itself, and the button is "Bingo!"
    await wait(60000)
    expect(vm(w).step).toBe(3)
    expect(button(w, 'Nächste Person')).toBeUndefined()
    await w.get('.fb-bingo.is-lit').trigger('click')
    expect(w.find('.fam-pod-head').text()).toBe('Du hast gewonnen!')
    expect(w.findAll('.fam-pod-col')).toHaveLength(2)
    expect(w.findAll('.fb-end')).toHaveLength(2)
    expect(useGameWins().rows.value).toEqual([{ game: 'bingo', players: [{ name: 'Spieler 1', wins: 1 }] }])
    await w.find('.fam-pod-again').trigger('click')
    expect(vm(w).phase).toBe('solo')
    expect(vm(w).step).toBe(0)
    expect(vm(w).marked.some(Boolean)).toBe(false)
    w.unmount()
  })
  it('Lamby has the first line: she calls "Bingo!" and wins', async () => {
    // her first row first (people 10-13, which the child has on its card but does not tick)
    const first = [10, 11, 12, 13]
    const w = await solo([...first, ...Array.from({ length: 26 }, (_, i) => i).filter((i) => !first.includes(i))])
    for (let i = 0; i < 4; i++) await button(w, 'Nächste Person')!.trigger('click')
    expect(w.find('.fb-solo-toast.is-bingo').text()).toBe('Lamby ruft: Bingo!')
    await wait(SOLO_SHOUT_MS + 50)
    expect(w.find('.fam-pod-head').text()).toBe('Lamby hat gewonnen!')
    expect(useGameWins().rows.value[0]!.players).toEqual([{ name: 'Lamby', wins: 1 }])
    w.unmount()
  })
  it('both lines with the same person: a tie', async () => {
    // the people 10-13 are the child's places 10-13 and her first row; the child needs the row 8-11, so 8 and 9 come first
    const first = [8, 9, 10, 11]
    const herRow = [12, 13]
    const w = await solo([12, 13, 10, 8, 9, 11, ...Array.from({ length: 26 }, (_, i) => i).filter((i) => ![...first, ...herRow].includes(i))])
    for (let i = 0; i < 6; i++) {
      await tickCalled(w)
      if (i < 5) await button(w, 'Nächste Person')!.trigger('click')
    }
    // her first row is 10, 11, 12, 13: complete with 11, the same person that completes the child's row
    await w.get('.fb-bingo').trigger('click')
    expect(w.find('.fam-pod-head').text()).toBe('Gleichstand!')
    expect(useGameWins().rows.value[0]!.players).toHaveLength(2)
    w.unmount()
  })
  it('a whole round played by itself always comes to an end', async () => {
    useLambiPlayer().setLevel('easy')
    const w = await open()
    await w.get('[data-test="bingo-vs-lambi"]').trigger('click')
    for (let i = 0; i < 80 && vm(w).phase === 'solo'; i++) {
      const bingo = w.find('.fb-bingo')
      if (bingo.exists()) await bingo.trigger('click')
      else await tickCalled(w)
      await wait(SOLO_CALM_MS + 50)
    }
    expect(vm(w).phase).toBe('won')
    expect(BINGO_LINES.length).toBe(10)
    expect(hasBingo(vm(w).marked) || hasBingo(vm(w).herMarked)).toBe(true)
    w.unmount()
  })
})

describe('the winner screen at the table', () => {
  it('a card alone: after "Bingo!" with a full line the family confirms and the winner screen comes', async () => {
    const w = await open()
    await w.find('.fam-start-play').trigger('click')
    await button(w, 'Ich spiele mit (meine Karte)')!.trigger('click')
    expect(w.find('.fb-confirm').exists()).toBe(false)
    for (const i of [0, 1, 2, 3]) await w.findAll('.bg-cell')[i]!.trigger('click')
    expect(w.find('.fb-confirm').exists()).toBe(false)
    await w.find('.fb-bingo').trigger('click')
    await w.get('.fb-confirm').trigger('click')
    expect(w.find('.fam-pod-head').text()).toBe('Bingo!')
    expect(w.find('.fb-grid--small').exists()).toBe(true)
    await w.find('.fam-pod-again').trigger('click')
    expect(vm(w).phase).toBe('card')
    w.unmount()
  })
  it('the reader: only a bingo that is true gets the winner screen', async () => {
    const w = await open()
    await w.find('.fam-start-play').trigger('click')
    await button(w, 'Ich lese vor')!.trigger('click')
    const v = vm(w)
    v.card = Array.from({ length: 16 }, (_, i) => i)
    v.order = Array.from({ length: 26 }, (_, i) => i)
    await flushPromises()
    for (const i of [0, 1, 2, 3]) await w.findAll('.bg-cell')[i]!.trigger('click')
    await w.find('.fb-bingo').trigger('click')
    expect(w.find('.fb-confirm').exists()).toBe(false)
    for (let i = 0; i < 3; i++) await button(w, 'Nächste Person')!.trigger('click')
    await w.find('.fb-bingo').trigger('click')
    await w.get('.fb-confirm').trigger('click')
    expect(w.find('.fam-pod-head').text()).toBe('Bingo!')
    w.unmount()
  })
})

describe('Lamby\'s seat on the page of the person (the players page of the game)', () => {
  const lobby = async () => {
    const w = await open()
    await w.find('.fam-start-play').trigger('click')
    return w
  }
  it('is there like in the other games: the seat is off at first, the ways and the level of the table game are shown', async () => {
    const w = await lobby()
    expect(vm(w).phase).toBe('lobby')
    expect(w.find('[data-test="lambi-seat"]').exists()).toBe(true)
    expect(w.get('[data-test="lambi-seat"]').attributes('aria-pressed')).toBe('false')
    expect(w.find('[data-test="lambi-levels"]').exists()).toBe(false)
    expect(w.find('[data-test="bingo-lobby-vs-lambi"]').exists()).toBe(false)
    expect(w.find('.fb-ways').exists()).toBe(true)
    expect(button(w, 'Ich lese vor')).toBeDefined()
    w.unmount()
  })
  it('a tap on her seat shows her levels and one button; the round against her begins with the level that was picked', async () => {
    const w = await lobby()
    await w.get('[data-test="lambi-seat"]').trigger('click')
    expect(w.get('[data-test="lambi-seat"]').attributes('aria-pressed')).toBe('true')
    expect(w.find('[data-test="lambi-levels"]').exists()).toBe(true)
    // the table and code ways are not offered while she plays along (only one phone, only against her)
    expect(w.find('.fb-ways').exists()).toBe(false)
    expect(button(w, 'Ich lese vor')).toBeUndefined()
    expect(w.find('[data-test="bingo-lobby-lambi"]').text()).toContain('Das Handy nennt die Namen')
    await w.get('[data-test="lambi-level-easy"]').trigger('click')
    expect(useLambiPlayer().level.value).toBe('easy')
    await w.get('[data-test="bingo-lobby-vs-lambi"]').trigger('click')
    expect(vm(w).phase).toBe('solo')
    expect(vm(w).herLevel).toBe('easy')
    expect(mine(w)).toHaveLength(16)
    expect(w.findAll('[data-test="bingo-her"] .bg-cell')).toHaveLength(16)
    w.unmount()
  })
  it('a tap on her seat again takes her out: the ways of the table game are back', async () => {
    const w = await lobby()
    await w.get('[data-test="lambi-seat"]').trigger('click')
    await w.get('[data-test="lambi-seat"]').trigger('click')
    expect(w.find('[data-test="bingo-lobby-vs-lambi"]').exists()).toBe(false)
    expect(w.find('.fb-ways').exists()).toBe(true)
    expect(button(w, 'Ich lese vor')).toBeDefined()
    w.unmount()
  })
  it('the name typed on the page stays, and "Again" at the end begins another round against her', async () => {
    const w = await lobby()
    await w.get('.fam-lobby input').setValue('Mia')
    await w.get('[data-test="lambi-seat"]').trigger('click')
    await w.get('[data-test="bingo-lobby-vs-lambi"]').trigger('click')
    expect(JSON.parse(localStorage.getItem('lk-family-names') ?? '[]')[0]).toBe('Mia')
    expect(w.findAll('.fam-bar-chip')[0]!.text()).toContain('Mia')
    w.unmount()
  })
  it('there is no seat when she is switched off in the app or the parents do not let her play', async () => {
    useLambi().setEnabled(false)
    let w = await lobby()
    expect(w.find('[data-test="lambi-seat"]').exists()).toBe(false)
    w.unmount()
    useLambi().setEnabled(true)
    useLambiPlayer().setAllowed(false)
    w = await lobby()
    expect(w.find('[data-test="lambi-seat"]').exists()).toBe(false)
    expect(w.find('.fb-ways').exists()).toBe(true)
    w.unmount()
  })
  it('the old way stays: the button "Against Lamby" on the title screen', async () => {
    const w = await open()
    await w.get('[data-test="bingo-vs-lambi"]').trigger('click')
    expect(vm(w).phase).toBe('solo')
    w.unmount()
  })
  it('coming to the game from outside she is only at the table when the child came through her menu', () => {
    expect(LAMBI_GAME_ROUTES).toContain('app-family-bingo')
    useLambiPlayer().setOn(true)
    lambiRouteChanged('app-family-bingo', 'app-family')
    expect(useLambiPlayer().on.value).toBe(false)
    useLambiPlayer().invite()
    lambiRouteChanged('app-family-bingo', 'app-family')
    expect(useLambiPlayer().on.value).toBe(true)
  })
})
