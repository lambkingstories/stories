/**
 * Lambi as a player of the family games (Anton 6.12.2026): her game rules (three levels) and her seat in "Find the pairs".
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'
import { AUTO_START, BOT_LEVELS, BOT_THINK_MS, FIXED_LEVELS, LAMBI_SEAT, LEVEL_SKILL, MemoryMind, botAnswer, botOrderPick, botWord, nextSkill, roundWinner, skillOf, type FixedLevel } from '@/utils/lambiBot'
import { buildMemory, isMatch, parseMemorySnap, MEMORY_SIZES } from '@/utils/memoryGame'
import { parseOrderSnap } from '@/utils/orderRace'
import { mulberry32 } from '@/utils/familyCode'
import useGameWins from '@/use/useGameWins'
import useLambiPlayer from '@/use/useLambiPlayer'
import { LAMBI_PLAY_UI } from '@/data/lambiPlay'

/** Plays a whole game of pairs alone and counts the moves. */
function soloMoves(level: FixedLevel, seed: number, pairs = 10): number {
  const rand = mulberry32(seed)
  const cards = buildMemory(pairs, rand, 30)
  const mind = new MemoryMind(LEVEL_SKILL[level], rand)
  const found: number[] = []
  let moves = 0
  while (found.length < cards.length && moves < 1000) {
    const a = mind.pick(cards, [], found)!
    mind.see(a, cards[a]!.scene)
    const b = mind.pick(cards, [a], found)!
    mind.see(b, cards[b]!.scene)
    moves++
    if (isMatch(cards[a]!, cards[b]!)) {
      found.push(a, b)
      mind.forget([a, b])
    }
  }
  return moves
}
const mean = (list: number[]) => list.reduce((x, y) => x + y, 0) / list.length

describe("Lambi's game rules", () => {
  it('finds all pairs, and the stronger she is the fewer moves she needs', () => {
    const avg = Object.fromEntries(FIXED_LEVELS.map((l) => [l, mean(Array.from({ length: 60 }, (_, i) => soloMoves(l, 100 + i)))])) as Record<FixedLevel, number>
    expect(avg.easy).toBeLessThan(200)
    expect(avg.strong).toBeLessThan(avg.medium)
    expect(avg.medium).toBeLessThan(avg.easy)
    // the strong level is close to a perfect memory (10 pairs: far below two moves a pair plus the first looks)
    expect(avg.strong).toBeLessThan(19)
  })

  it('never turns a card that lies face up or is gone, and never the same card twice in a move', () => {
    const rand = mulberry32(7)
    const cards = buildMemory(6, rand, 30)
    const mind = new MemoryMind(0.5, rand)
    const found = [cards[0]!.id, cards.find((c) => c.id !== 0 && c.scene === cards[0]!.scene)!.id]
    for (let i = 0; i < 200; i++) {
      const a = mind.pick(cards, [], found)!
      expect(found).not.toContain(a)
      const b = mind.pick(cards, [a], found)!
      expect(b).not.toBe(a)
      expect(found).not.toContain(b)
    }
    expect(mind.pick(cards, [], cards.map((c) => c.id))).toBeNull()
  })

  it('only knows what was turned over: with a perfect memory she takes a pair she has seen, and the partner of an open card', () => {
    const cards = [0, 1, 0, 1, 2, 2].map((scene, id) => ({ id, scene }))
    const mind = new MemoryMind(1, () => 0)
    expect(mind.knows(0)).toBe(false)
    mind.see(0, 0)
    mind.see(2, 0)
    expect([0, 2]).toContain(mind.pick(cards, [], []))
    expect(mind.pick(cards, [0], [])).toBe(2)
    mind.forget([0, 2])
    // nothing known: she turns a card she does not know
    mind.see(1, 1)
    expect(mind.pick(cards, [4], [0, 2])).not.toBe(1)
    expect(mind.pick(cards, [3], [0, 2])).toBe(1)
  })

  it('answers quiz questions by her level, and a wrong answer is never the right one', () => {
    const rand = mulberry32(3)
    const share = (l: FixedLevel) => Array.from({ length: 2000 }, () => botAnswer(2, 4, LEVEL_SKILL[l], rand)).filter((a) => a === 2).length / 2000
    const s = { easy: share('easy'), medium: share('medium'), strong: share('strong') }
    expect(s.easy).toBeGreaterThan(0.35)
    expect(s.easy).toBeLessThan(0.55)
    expect(s.medium).toBeGreaterThan(s.easy)
    expect(s.strong).toBeGreaterThan(0.85)
    expect(botAnswer(1, 3, 0, () => 0.99)).not.toBe(1)
    for (let i = 0; i < 50; i++) expect([0, 1, 2, 3]).toContain(botAnswer(0, 4, 0, rand))
  })

  it('in the order race she taps the next card or (by her level) another one that lies there', () => {
    expect(botOrderPick('b', ['a', 'b', 'c'], 1, () => 0)).toBe('b')
    expect(['a', 'c']).toContain(botOrderPick('b', ['a', 'b', 'c'], 0, () => 0.99))
    // the last card is always right
    expect(botOrderPick('b', ['b'], 0, () => 0.99)).toBe('b')
  })

  it('in the Wortreise she draws a word of the grid or passes', () => {
    expect(botWord([], 1, () => 0)).toBeNull()
    expect(botWord(['ARCHE', 'NOAH', 'TAUBE'], 0, () => 0)).toBe('NOAH')
    expect(botWord(['ARCHE', 'NOAH', 'REGENBOGEN'], 1, () => 0)).toBe('REGENBOGEN')
    expect(botWord(['ARCHE', 'NOAH'], 0, () => 0.99)).toBeNull()
  })

  it('"like me": she gets better when the child wins and eases off when she wins, between easy and strong', () => {
    expect(skillOf('auto', AUTO_START)).toBe(AUTO_START)
    expect(skillOf('strong', 0)).toBe(1)
    let s = AUTO_START
    for (let i = 0; i < 20; i++) s = nextSkill(s, 'child')
    expect(s).toBe(1)
    for (let i = 0; i < 20; i++) s = nextSkill(s, 'lambi')
    expect(s).toBe(0)
    expect(nextSkill(0.4, 'tie')).toBe(0.4)
    // a skill between two levels plays between them
    const rand = mulberry32(11)
    const share = (k: number) => Array.from({ length: 3000 }, () => botAnswer(1, 4, k, rand)).filter((a) => a === 1).length / 3000
    expect(share(0.25)).toBeGreaterThan(share(0) - 0.03)
    expect(share(0.25)).toBeLessThan(share(0.5) + 0.03)
    expect(roundWinner([3, 5])).toBe('lambi')
    expect(roundWinner([6, 2, 5])).toBe('child')
    expect(roundWinner([4, 4])).toBe('tie')
  })

  it('her tip names only a card she is sure about', () => {
    const cards = [0, 1, 0, 1].map((scene, id) => ({ id, scene }))
    const mind = new MemoryMind(1, () => 0)
    expect(mind.sure(cards, [], [])).toBeNull()
    mind.see(2, 0)
    expect(mind.sure(cards, [0], [])).toBe(2)
    expect(mind.sure(cards, [1], [])).toBeNull()
    mind.see(0, 0)
    expect([0, 2]).toContain(mind.sure(cards, [], []))
  })

  it('has her words in three languages, for every level', () => {
    for (const lang of ['de', 'en', 'es'] as const) for (const l of BOT_LEVELS) expect(LAMBI_PLAY_UI[lang].levels[l].length && LAMBI_PLAY_UI[lang].hints[l].length).toBeGreaterThan(0)
  })
})

describe('a kept round with Lambi', () => {
  it('pairs: her seat has its own points, and a wrong level is thrown away', () => {
    const cards = buildMemory(MEMORY_SIZES.small.pairs, mulberry32(1))
    const base = { size: 'small', playerCount: 1, names: ['Mia'], cards, open: [], found: [], turn: 1, scores: [0, 0], moves: 0 }
    expect(parseMemorySnap({ ...base, lambi: 'medium' })?.lambi).toBe('medium')
    // without her there is no second seat
    expect(parseMemorySnap(base)).toBeNull()
    expect(parseMemorySnap({ ...base, lambi: 'genius' })).toBeNull()
    expect(parseMemorySnap({ ...base, turn: 0, scores: [0] })?.lambi).toBeUndefined()
  })

  it('order race: the turns count her seat', () => {
    const base = { phase: 'handover', playerCount: 1, rounds: 1, count: 5, only: '', names: ['Mia'], turn: 1, scores: [3, 0], round: null, mixed: [], picked: [], missed: [], tried: [] }
    expect(parseOrderSnap({ ...base, lambi: 'easy' })?.lambi).toBe('easy')
    expect(parseOrderSnap(base)).toBeNull()
  })
})

// ── the game of pairs with Lambi at the table ───────────────────────────────────────────────────────────────────
vi.mock('@/use/useSfx', () => ({
  default: () => ({ play: vi.fn(), preload: vi.fn(), stopAll: vi.fn(), lengthOf: () => 0, enabled: { value: true }, setEnabled: vi.fn(), toggle: vi.fn(), playedSince: () => true })
}))
vi.mock('vue-router', async (orig) => {
  const real = await orig<typeof import('vue-router')>()
  return { ...real, useRoute: () => ({ params: {}, query: {}, name: 'app-family-memory' }), useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), resolve: () => ({ path: '/app/familien-spiele' }), beforeEach: vi.fn(), afterEach: vi.fn(), onError: vi.fn(), options: { history: { state: {} } } }) }
})
vi.mock('@/use/useMusic', () => ({ default: () => ({ playFamily: vi.fn(), playGame: vi.fn(), stop: vi.fn() }) }))
vi.stubGlobal('APP_VERSION', 'test')
Element.prototype.scrollIntoView = vi.fn()
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))
const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: withGameTexts(messages) as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n], stubs: { 'router-link': true } }, attachTo: document.body }

describe('Lambi at the table of "Find the pairs"', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    useLambiPlayer().reset()
    useGameWins().reset()
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('the players page offers her, with three levels; she gets a seat and her own picture, and plays her turn by herself', async () => {
    const { default: Memory } = await import('@/views/app/AppFamilyMemoryView.vue')
    const w = mount(Memory, opts)
    await flushPromises()
    await w.find('.fam-start-play').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="lambi-seat"]').exists()).toBe(true)
    expect(w.find('[data-test="lambi-level-easy"]').exists()).toBe(false)
    await w.get('[data-test="lambi-seat"]').trigger('click')
    await w.get('[data-test="lambi-level-strong"]').trigger('click')
    expect(useLambiPlayer().on.value).toBe(true)
    expect(useLambiPlayer().level.value).toBe('strong')
    // one child and Lambi
    const one = w.findAll('.fam-lobby-count *').find((b) => b.text().trim() === '1' && b.element.children.length === 0)
    await one?.trigger('click')
    await w.find('.fam-lobby-go button').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="memory-board"]').exists()).toBe(true)
    const chips = w.findAll('.fam-bar-chip')
    expect(chips.at(-1)!.text()).toContain('Lambi')
    expect(chips.at(-1)!.find('.mtk.is-lambi').exists()).toBe(true)

    // the child turns two cards that are no pair: then it is her turn
    const cards = w.findAll('.fm-card')
    const scenes = (w.vm as unknown as { cards: { id: number; scene: number }[] }).cards
    const second = scenes.find((c) => c.id !== 0 && c.scene !== scenes[0]!.scene)!.id
    await cards[0]!.trigger('click')
    await cards[second]!.trigger('click')
    await vi.advanceTimersByTimeAsync(1200)
    expect(w.get('[data-test="memory-board"]').classes()).toContain('is-lambi')
    // while it is her turn a tap of the child does nothing
    await cards[1]!.trigger('click')
    expect(w.findAll('.fm-card.is-face').length).toBe(0)
    // she turns her first card after her thinking time, then the second
    await vi.advanceTimersByTimeAsync(BOT_THINK_MS + 50)
    expect(w.findAll('.fm-card.is-face').length).toBe(1)
    await vi.advanceTimersByTimeAsync(BOT_THINK_MS + 50)
    expect(w.findAll('.fm-card.is-face').length).toBe(2)
    // the round goes on to its end without anybody touching it wrongly: play it out
    for (let i = 0; i < 400 && w.find('[data-test="memory-board"]').exists(); i++) {
      if (!w.get('[data-test="memory-board"]').classes().includes('is-lambi')) {
        const hidden = w.findAll('.fm-card').filter((c) => !c.classes().includes('is-face'))
        if (hidden.length) await hidden[0]!.trigger('click')
      }
      await vi.advanceTimersByTimeAsync(600)
    }
    expect(w.find('[data-test="memory-board"]').exists()).toBe(false)
    expect(w.text()).toContain('Lambi')
    expect(LAMBI_SEAT).toBe(99)
    w.unmount()
  })

  // (6.12.2026: she stood still at her hand-over, because the finished row of the child before her was still there)
  it('in the order race she takes her turns by herself, and the round comes to its end', async () => {
    const { default: Order } = await import('@/views/app/AppFamilyOrderView.vue')
    const w = mount(Order, opts)
    await flushPromises()
    await w.find('.fam-start-play').trigger('click')
    await flushPromises()
    await w.get('[data-test="lambi-seat"]').trigger('click')
    const one = w.findAll('.fam-lobby-count *').find((b) => b.text().trim() === '1' && b.element.children.length === 0)
    await one?.trigger('click')
    await w.find('.fam-lobby-go button').trigger('click')
    await flushPromises()
    type Vm = { phase: string; lambiTurn: boolean; round: { titles: string[] } | null; picked: string[]; done: boolean; next: () => void }
    const vm = w.vm as unknown as Vm
    let herTurns = 0
    let was = false
    for (let i = 0; i < 600 && vm.phase !== 'result'; i++) {
      if (vm.lambiTurn && !was) herTurns++
      was = vm.lambiTurn
      if (vm.phase === 'handover') {
        // her hand-over is hers: nobody presses the button for her
        if (!vm.lambiTurn) await w.get('.fo-show').trigger('click')
      } else if (vm.done) vm.next()
      else if (!vm.lambiTurn) {
        const want = vm.round!.titles[vm.picked.length]!
        await w.findAll('.fo-card').find((c) => c.text().includes(want))!.trigger('click')
      }
      await vi.advanceTimersByTimeAsync(500)
    }
    expect(vm.phase).toBe('result')
    expect(herTurns).toBeGreaterThan(0)
    // the round is in the statistics of the page "Spielen": somebody has won it
    const rows = useGameWins().rows.value
    expect(rows.map((r) => r.game)).toEqual(['order'])
    expect(rows[0]!.players.length).toBeGreaterThan(0)
    w.unmount()
  })
})
