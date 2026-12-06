/**
 * Thirteen ideas for Lambi (Anton 6.12.2026): her place under the stall (game of the day, trophy shelf, the stall grows, favourite game), the
 * parents' switch, "like me", playing together, her sleep at "Good night", the field she paints, and her words that stay silent without a recording.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'
import useLambi from '@/use/useLambi'
import useLambiPlayer, { readLambiPlayer } from '@/use/useLambiPlayer'
import { AUTO_START, LEVEL_SKILL } from '@/utils/lambiBot'
import { LAMBI_GAMES, LAMBI_PLAY_UI, PAINTED_SAYS, PLAY_MORE, PLAY_SAYS, STALL_THINGS, gameOfDay, stallThings } from '@/data/lambiPlay'
import { CORNER_UI } from '@/data/lambiControls'
import { clipsFor } from '@/use/useLambiVoice'
import { FIELD_MAX_SHARE, emptyFields, pickField } from '@/utils/lambiPaintField'

vi.stubGlobal('APP_VERSION', 'test')
const push = vi.fn()
vi.mock('vue-router', async (orig) => {
  const real = await orig<typeof import('vue-router')>()
  return { ...real, useRoute: () => ({ params: {}, query: {}, name: 'app-gameroom' }), useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }) }
})

const i18n = createI18n({ legacy: false, locale: 'de', fallbackLocale: 'de', messages: withGameTexts(messages) as never, missingWarn: false, fallbackWarn: false })
const opts = { global: { plugins: [i18n] } }
const player = useLambiPlayer()

beforeEach(() => {
  localStorage.clear()
  player.reset()
  useLambi().reset()
  push.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('what is kept about Lambi as a player', () => {
  it('reads the first version (on, three levels) and anything broken without a fuss', () => {
    expect(readLambiPlayer(JSON.stringify({ on: true, level: 'strong' }))).toMatchObject({ mode: 'versus', level: 'strong', allowed: true, maxLevel: 'strong' })
    expect(readLambiPlayer('{nonsense')).toMatchObject({ mode: 'off', level: 'auto', skill: AUTO_START })
    expect(readLambiPlayer(JSON.stringify({ mode: 'together', stats: { child: -3, lambi: 2.5, tie: 'x', together: 4 }, maxLevel: 'huge' })).stats).toEqual({ child: 0, lambi: 0, tie: 0, together: 4 })
  })

  it('counts how the rounds ended, for her shelf', () => {
    player.finish('child', 'easy')
    player.finish('child', 'easy')
    player.finish('lambi', 'easy')
    player.finish('tie', 'easy')
    player.finish('together', 'auto')
    expect(player.stats.value).toEqual({ child: 2, lambi: 1, tie: 1, together: 1 })
    expect(player.rounds.value).toBe(5)
  })

  it('"like me": she gets better when the child wins and eases off when she wins, only at that level', () => {
    const start = player.skillOf('auto')
    player.finish('child', 'auto')
    const better = player.skillOf('auto')
    expect(better).toBeGreaterThan(start)
    player.finish('lambi', 'auto')
    expect(player.skillOf('auto')).toBeLessThan(better)
    const now = player.skillOf('auto')
    player.finish('child', 'medium')
    expect(player.skillOf('auto')).toBe(now)
    // a round together does not move it either
    player.finish('together', 'auto')
    expect(player.skillOf('auto')).toBe(now)
  })

  it('the parents can take her out of the games and cap how well she plays', () => {
    player.setMode('versus')
    player.setLevel('strong')
    player.setMaxLevel('easy')
    expect(player.level.value).toBe('easy')
    expect(player.levels.value).toEqual(['easy', 'auto'])
    for (let i = 0; i < 12; i++) player.finish('child', 'auto')
    expect(player.skillOf('auto')).toBeLessThanOrEqual(LEVEL_SKILL.easy)
    player.setAllowed(false)
    expect(player.on.value).toBe(false)
    expect(player.mode.value).toBe('off')
    expect(player.together.value).toBe(false)
  })

  it('does not sit at the table while Lambi is switched off in the whole app', () => {
    player.setMode('versus')
    expect(player.on.value).toBe(true)
    useLambi().setEnabled(false)
    expect(player.allowed.value).toBe(false)
    expect(player.on.value).toBe(false)
    useLambi().setEnabled(true)
    expect(player.on.value).toBe(true)
  })

  it('knows the game the child starts most often, from the second time on', () => {
    player.played('quiz')
    expect(player.favourite.value).toBeNull()
    player.played('memory')
    player.played('memory')
    expect(player.favourite.value).toBe('memory')
  })

  it('keeps all of it on the device', () => {
    player.setMode('together')
    player.finish('together', 'auto')
    player.played('order')
    expect(readLambiPlayer(localStorage.getItem('lk-lambi-player-v1'))).toMatchObject({ mode: 'together', stats: { together: 1 }, plays: { order: 1 } })
  })
})

describe('her place under the stall', () => {
  it('has one game of the day that stays the same all day and changes from day to day', () => {
    const a = gameOfDay(new Date(2026, 11, 6, 7, 0))
    expect(gameOfDay(new Date(2026, 11, 6, 22, 30)).id).toBe(a.id)
    const week = new Set([0, 1, 2, 3].map((d) => gameOfDay(new Date(2026, 11, 6 + d, 12)).id))
    expect(week.size).toBe(LAMBI_GAMES.length)
  })

  it('lets the stall grow with the rounds played', () => {
    expect(stallThings(0)).toMatchObject({ have: [], next: { id: 'glocke' } })
    expect(stallThings(8).have.map((t) => t.id)).toEqual(['glocke', 'decke'])
    expect(stallThings(1000).next).toBeNull()
    expect(STALL_THINGS.map((t) => t.rounds)).toEqual([...STALL_THINGS.map((t) => t.rounds)].sort((x, y) => x - y))
  })

  it('shows the game of the day, the shelf with the counts and the next thing for the stall', async () => {
    player.finish('child', 'easy')
    player.finish('lambi', 'easy')
    player.finish('together', 'easy')
    const { default: Place } = await import('@/components/molecules/LambiPlayPlace.vue')
    const w = mount(Place, opts)
    await flushPromises()
    expect(w.get('[data-test="lambi-day-name"]').text().length).toBeGreaterThan(2)
    expect(w.get('[data-test="shelf-child"]').text()).toBe('1')
    expect(w.get('[data-test="shelf-lambi"]').text()).toBe('1')
    expect(w.get('[data-test="shelf-together"]').text()).toBe('1')
    // three rounds: the bell is there, the blanket comes next
    expect(w.get('.lpp-have').text()).toContain('Glocke')
    expect(w.get('[data-test="lambi-things"]').text()).toContain('Noch 5× mit Lambi spielen, dann kommt: eine warme Decke')
    expect(w.find('[data-test="lambi-fav"]').exists()).toBe(false)
    w.unmount()
  })

  it('starts the game of the day with her at the table', async () => {
    const { default: Place } = await import('@/components/molecules/LambiPlayPlace.vue')
    const w = mount(Place, opts)
    expect(player.on.value).toBe(false)
    await w.get('[data-test="lambi-day-go"]').trigger('click')
    expect(player.on.value).toBe(true)
    expect(push).toHaveBeenCalledWith({ name: gameOfDay().route })
    w.unmount()
  })

  it('offers the favourite game once there is one, and nothing of her games when the parents said no', async () => {
    player.played('wortreise')
    player.played('wortreise')
    const { default: Place } = await import('@/components/molecules/LambiPlayPlace.vue')
    const w = mount(Place, opts)
    await w.get('[data-test="lambi-fav-go"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'app-family-wortreise' })
    player.setAllowed(false)
    await flushPromises()
    expect(w.find('[data-test="lambi-day"]').exists()).toBe(false)
    expect(w.find('[data-test="lambi-shelf"]').exists()).toBe(false)
    w.unmount()
  })
})

describe('the parents\' switch', () => {
  it('turns her off for the games and sets the highest level', async () => {
    const { default: Card } = await import('@/components/molecules/LambiParentCard.vue')
    const w = mount(Card, opts)
    expect(w.get('[data-test="lambi-allow-yes"]').attributes('aria-checked')).toBe('true')
    await w.get('[data-test="lambi-max-medium"]').trigger('click')
    expect(player.maxLevel.value).toBe('medium')
    await w.get('[data-test="lambi-allow-no"]').trigger('click')
    expect(player.allowed.value).toBe(false)
    w.unmount()
  })

  it('hides her card on the players\' page and her tip button then', async () => {
    const { default: Card } = await import('@/components/molecules/family/FamilyLambiCard.vue')
    const { default: Tip } = await import('@/components/molecules/family/FamilyLambiTip.vue')
    const card = mount(Card, opts)
    const tip = mount(Tip, { ...opts, props: { left: 3 } })
    expect(card.find('[data-test="lambi-play-versus"]').exists()).toBe(true)
    expect(tip.find('[data-test="lambi-tip"]').exists()).toBe(true)
    player.setAllowed(false)
    await flushPromises()
    expect(card.find('[data-test="lambi-play-versus"]').exists()).toBe(false)
    expect(tip.find('[data-test="lambi-tip"]').exists()).toBe(false)
    card.unmount()
    tip.unmount()
  })
})

describe('Lambi at "Good night"', () => {
  it('yawns first and is asleep after a while; at the end she sleeps at once', async () => {
    vi.useFakeTimers()
    const { default: Sleeper } = await import('@/components/molecules/LambiSleeper.vue')
    const w = mount(Sleeper, opts)
    expect(w.get('[data-test="lambi-sleeper"]').classes()).not.toContain('is-asleep')
    expect(w.get('[data-test="lambi-sleeper"]').attributes('src')).toContain('gaehnen')
    vi.advanceTimersByTime(26000)
    await flushPromises()
    expect(w.get('[data-test="lambi-sleeper"]').classes()).toContain('is-asleep')
    expect(w.get('[data-test="lambi-sleeper"]').attributes('src')).toContain('schlafen')
    const deep = mount(Sleeper, { ...opts, props: { deep: true } })
    expect(deep.get('[data-test="lambi-sleeper"]').classes()).toContain('is-asleep')
    // while she lies here the Lambi that walks around the app stays away (never two of her on one screen)
    expect(useLambi().lyingDown.value).toBe(true)
    w.unmount()
    expect(useLambi().lyingDown.value).toBe(true)
    deep.unmount()
    expect(useLambi().lyingDown.value).toBe(false)
    expect(readFileSync('src/components/molecules/LambiGuide.vue', 'utf8')).toMatch(/const walkScreen = computed\(.*!lambi\.lyingDown\.value\)/)
  })

  it('stands on the page while a story is told and at its end', () => {
    const src = readFileSync('src/views/app/AppGoodNightView.vue', 'utf8')
    expect(src).toMatch(/LambiSleeper\(:key="currentTitle"/)
    expect(src).toMatch(/LambiSleeper\(deep/)
  })
})

describe('the field Lambi paints', () => {
  // 20 x 10: an outline down the middle column 9 and one across row 5 on the right; left field 90 px, right upper 50, right lower 40
  const W = 20, H = 10
  const labels = new Int32Array(W * H)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) labels[y * W + x] = x === 9 ? 0 : x < 9 ? 1 : y === 5 ? 0 : y < 5 ? 2 : 3

  it('takes fields of a middle size that have no paint yet, the biggest first', () => {
    // nothing fits the usual sizes here (every field is too big a part of the picture) …
    expect(90 / (W * H)).toBeGreaterThan(FIELD_MAX_SHARE)
    expect(emptyFields(labels, W, H, () => false)).toEqual([])
    // … so the same shape in a picture twelve times as big: a strip of it
    const big = new Int32Array(W * H * 12)
    big.set(labels)
    const fields = emptyFields(big, W, H * 12, () => false)
    expect(fields.map((f) => f.label)).toEqual([1, 2, 3])
    for (const f of fields) expect(big[f.y * W + f.x]).toBe(f.label)
    // a field the child has painted is left alone
    const painted = emptyFields(big, W, H * 12, (i) => big[i] === 1)
    expect(painted.map((f) => f.label)).toEqual([2, 3])
  })

  it('picks one of the three biggest, or none when all is painted', () => {
    const big = new Int32Array(W * H * 12)
    big.set(labels)
    const fields = emptyFields(big, W, H * 12, () => false)
    expect(pickField(fields, () => 0)!.label).toBe(1)
    expect(pickField(fields, () => 0.99)!.label).toBe(3)
    expect(pickField([])).toBeNull()
  })

  it('is asked for in her menu at the sheet and done by the painting app in the chosen colour', () => {
    const lambi = useLambi()
    const before = lambi.paintFieldRequest.value
    lambi.askPaintField()
    expect(lambi.paintFieldRequest.value).toBe(before + 1)
    const corner = readFileSync('src/components/molecules/LambiCorner.vue', 'utf8')
    expect(corner).toMatch(/key: 'paint-field'/)
    expect(corner).toMatch(/key: 'tip'/)
    const view = readFileSync('src/views/app/AppColoringView.vue', 'utf8')
    expect(view).toMatch(/lambiAtSheet\.paintFieldRequest\.value/)
    expect(view).toMatch(/commitHistory\(undefined, 'fill'\)\r?\n\}\r?\nwatch\(/)
    for (const l of ['de', 'en', 'es'] as const) {
      expect(CORNER_UI[l].paintField.length).toBeGreaterThan(5)
      expect(CORNER_UI[l].tip.length).toBeGreaterThan(5)
    }
  })
})

describe('her words while playing', () => {
  it('are written in all three languages', () => {
    for (const l of ['de', 'en', 'es'] as const) {
      for (const g of Object.values(PLAY_SAYS)) expect(g[l].length).toBeGreaterThan(0)
      for (const m of Object.values(PLAY_MORE)) expect(m[l].length).toBeGreaterThan(3)
      expect(PAINTED_SAYS[l].length).toBeGreaterThan(3)
      expect(LAMBI_PLAY_UI[l].modes).toBeTruthy()
    }
  })

  it('stay silent and without a bubble as long as there is no recording (never the device voice)', async () => {
    const { default: Mate } = await import('@/components/molecules/family/FamilyLambiMate.vue')
    const w = mount(Mate, opts)
    player.feel('cheer', 1500, 'youWon')
    await flushPromises()
    expect(w.find('[data-test="lambi-mate"]').exists()).toBe(true)
    const recorded = clipsFor([PLAY_MORE.youWon.de], 'de').length > 0
    expect(w.find('.flm-say').exists()).toBe(recorded)
    const mate = readFileSync('src/components/molecules/family/FamilyLambiMate.vue', 'utf8')
    expect(mate).not.toMatch(/speechSynthesis/)
    w.unmount()
  })
})
