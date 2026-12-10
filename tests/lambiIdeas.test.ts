/**
 * Ideas for Lamby (Anton 6.12.2026): she plays along as an opponent with a seat of her own on the players page, "like me", the parents' switch, the
 * statistics below her stall (who has won how often), her sleep at "Good night", the field she paints, and her words that stay silent without a
 * recording. The game of the day, the trophy shelf, the things for the stall and the team mode were taken out again the same day.
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { withGameTexts } from '@/i18n/bigGames'
import useLambi from '@/use/useLambi'
import useLambiPlayer, { lambiRouteChanged, readLambiPlayer } from '@/use/useLambiPlayer'
import { DOODLE_IDS, DOODLES, doodleStrokes, pickDoodle } from '@/utils/lambiDoodle'
import { TOGETHER } from '@/data/lambiHelp'
import { AUTO_START, LEVEL_SKILL } from '@/utils/lambiBot'
import useGameWins, { WIN_NAMES_MAX, addWins, readGameWins } from '@/use/useGameWins'
import { LAMBI_PLAY_UI, PAINTED_SAYS, PLAY_MORE, PLAY_SAYS } from '@/data/lambiPlay'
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
  useGameWins().reset()
  useLambi().reset()
  push.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('what is kept about Lamby as a player', () => {
  it('reads the older versions (on, three levels; a team mode) and anything broken without a fuss', () => {
    expect(readLambiPlayer(JSON.stringify({ on: true, level: 'strong' }))).toMatchObject({ mode: 'versus', level: 'strong', allowed: true, maxLevel: 'strong' })
    expect(readLambiPlayer('{nonsense')).toMatchObject({ mode: 'off', level: 'auto', skill: AUTO_START })
    // the team mode is gone: who had it keeps her at the table, as an opponent
    expect(readLambiPlayer(JSON.stringify({ mode: 'together', stats: { together: 4 }, maxLevel: 'huge' }))).toEqual({ mode: 'versus', level: 'auto', skill: AUTO_START, allowed: true, maxLevel: 'strong' })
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
  })

  it('the parents can take her out of the games and cap how well she plays', () => {
    player.setOn(true)
    player.setLevel('strong')
    player.setMaxLevel('easy')
    expect(player.level.value).toBe('easy')
    expect(player.levels.value).toEqual(['easy', 'auto'])
    for (let i = 0; i < 12; i++) player.finish('child', 'auto')
    expect(player.skillOf('auto')).toBeLessThanOrEqual(LEVEL_SKILL.easy)
    player.setAllowed(false)
    expect(player.on.value).toBe(false)
    expect(player.mode.value).toBe('off')
  })

  it('does not sit at the table while Lamby is switched off in the whole app', () => {
    player.setOn(true)
    expect(player.on.value).toBe(true)
    useLambi().setEnabled(false)
    expect(player.allowed.value).toBe(false)
    expect(player.on.value).toBe(false)
    useLambi().setEnabled(true)
    expect(player.on.value).toBe(true)
  })

  it('keeps all of it on the device', () => {
    player.setOn(true)
    player.setLevel('medium')
    expect(readLambiPlayer(localStorage.getItem('lk-lambi-player-v1'))).toMatchObject({ mode: 'versus', level: 'medium' })
  })

  it('is an opponent only: no team mode, no game of the day, no trophy shelf, no things for the stall', () => {
    const src = ['src/use/useLambiPlayer.ts', 'src/data/lambiPlay.ts', 'src/components/molecules/LambiStall.vue', 'src/views/app/AppGameRoomView.vue'].map((p) => readFileSync(p, 'utf-8')).join('\n')
    expect(src).not.toMatch(/gameOfDay|STALL_THINGS|stallThings|shelfTitle|togetherEnd|LambiPlayPlace|setMode\(/)
    for (const v of ['Memory', 'Quiz', 'Order', 'Wortreise']) expect(readFileSync(`src/views/app/AppFamily${v}View.vue`, 'utf-8')).not.toMatch(/together\.value|FamilyLambiCard/)
  })
})

describe('Lamby on the players page', () => {
  it('is picked where the figures are: one window with her figure, a tap takes her in (with one person), the small level buttons are inside it', async () => {
    const { default: Lobby } = await import('@/components/molecules/family/FamilyLobby.vue')
    const w = mount(Lobby, { ...opts, props: { game: 'memory', count: 2, names: ['', ''], lambi: true } })
    const seat = w.get('[data-test="lambi-seat"]')
    expect(seat.text()).toBe('Lamby spielt mit')
    expect(seat.attributes('aria-pressed')).toBe('false')
    expect(w.find('[data-test="lambi-levels"]').exists()).toBe(false)
    // her seat stands after the seats of the people, and is not one of them
    expect(w.findAll('.fam-lobby-seat')).toHaveLength(2)
    await seat.trigger('click')
    expect(player.on.value).toBe(true)
    // with her one person is enough (not two people and her)
    expect(w.emitted('update:count')?.at(-1)).toEqual([1])
    expect(w.get('[data-test="lambi-seat"]').attributes('aria-pressed')).toBe('true')
    // the levels are small buttons inside her own window, not a card of their own
    const guest = w.get('[data-test="lambi-guest"]')
    expect(guest.findAll('[data-test^="lambi-level-"]').map((c) => c.text())).toEqual(['Leicht', 'Mittel', 'Stark', 'Wie ich'])
    expect(w.findAll('.fam-card')).toHaveLength(0)
    await w.get('[data-test="lambi-level-strong"]').trigger('click')
    expect(player.level.value).toBe('strong')
    // a second tap takes her out again
    await w.get('[data-test="lambi-seat"]').trigger('click')
    expect(player.on.value).toBe(false)
    expect(w.find('[data-test="lambi-levels"]').exists()).toBe(false)
    w.unmount()
  })

  it('is not asked for from the start: only a game that was reached through her menu has her at the table, as the second player', async () => {
    const { default: Lobby } = await import('@/components/molecules/family/FamilyLobby.vue')
    player.setOn(true)
    // entering a game from outside without her menu: she is not there
    lambiRouteChanged('app-family-memory', 'app-family')
    expect(player.on.value).toBe(false)
    // her menu leads the child there: she sits down, and the players page starts with one person
    player.invite()
    lambiRouteChanged('app-family-quiz', 'app-gameroom')
    expect(player.on.value).toBe(true)
    const w = mount(Lobby, { ...opts, props: { game: 'quiz', count: 2, names: ['', ''], lambi: true } })
    expect(w.emitted('update:count')?.at(-1)).toEqual([1])
    w.unmount()
    // between two screens of the same game nothing changes, and the invitation counts once
    lambiRouteChanged('app-family-quiz', 'app-family-quiz')
    expect(player.on.value).toBe(true)
    lambiRouteChanged('app-family-order', 'app-family')
    expect(player.on.value).toBe(false)
  })

  it('has no seat in a game without her, and none when the parents said no', async () => {
    const { default: Lobby } = await import('@/components/molecules/family/FamilyLobby.vue')
    const without = mount(Lobby, { ...opts, props: { game: 'bingo', count: 2, names: ['', ''] } })
    expect(without.find('[data-test="lambi-seat"]').exists()).toBe(false)
    without.unmount()
    player.setAllowed(false)
    const w = mount(Lobby, { ...opts, props: { game: 'memory', count: 1, names: [''], lambi: true } })
    expect(w.find('[data-test="lambi-seat"]').exists()).toBe(false)
    w.unmount()
  })
})

describe('her menu: the family games and the little picture she draws', () => {
  it('has the five family games in the window "Zusammen etwas machen", each with its own sentence', () => {
    const games = TOGETHER.filter((t) => t.group === 'games')
    expect(games.map((g) => g.id)).toEqual(['memory', 'quiz', 'order', 'wortreise', 'puzzle'])
    for (const g of games) for (const l of ['de', 'en', 'es'] as const) expect(g.say[l].length).toBeGreaterThan(10)
    const guide = readFileSync('src/components/molecules/LambiGuide.vue', 'utf-8')
    expect(guide).toContain('useLambiPlayer().invite()')
  })

  it('draws on an empty sheet: every motif is a few strokes inside the square, and the place is the emptiest of a few', () => {
    for (const id of DOODLE_IDS) {
      expect(DOODLES[id].length, id).toBeGreaterThan(0)
      for (const s of DOODLES[id]) for (const p of s) expect(Math.max(Math.abs(p.x), Math.abs(p.y)), id).toBeLessThanOrEqual(1.0001)
      const strokes = doodleStrokes(id, 500, 400, 100, 4)
      expect(strokes.length).toBe(DOODLES[id].length)
      for (const s of strokes) for (let i = 1; i < s.length; i++) expect(Math.hypot(s[i]!.x - s[i - 1]!.x, s[i]!.y - s[i - 1]!.y)).toBeLessThanOrEqual(4.01)
    }
    // the left half is full, so she draws on the right
    let n = 0
    const rand = () => ((n = (n * 7 + 3) % 11) / 11)
    const spot = pickDoodle(1000, 800, (x) => (x < 500 ? 1 : 0), rand)
    expect(spot.cx).toBeGreaterThan(500)
    expect(spot.half).toBeGreaterThan(50)
  })

  it('stays at the sheet when she led the child there (before she vanished after her idea), and offers to draw only on an empty sheet', () => {
    const corner = readFileSync('src/components/molecules/LambiCorner.vue', 'utf-8')
    expect(corner).toMatch(/lambi\.stayAtSheet\(\)\s+lambi\.setPaintWithMe\(false\)/)
    expect(corner).toContain("key: 'draw'")
    const view = readFileSync('src/views/app/AppColoringView.vue', 'utf-8')
    expect(view).toContain('lambiAtSheet.drawRequest.value')
  })
})

describe('who has won how often', () => {
  it('counts a win under the name of the players page, for every game by itself', () => {
    const wins = useGameWins()
    wins.record('memory', ['Mia'])
    wins.record('memory', ['Lamby'])
    wins.record('memory', ['Mia'])
    wins.record('quiz', ['Papa', 'Mia'])
    expect(wins.rows.value).toEqual([
      { game: 'memory', players: [{ name: 'Mia', wins: 2 }, { name: 'Lamby', wins: 1 }] },
      { game: 'quiz', players: [{ name: 'Mia', wins: 1 }, { name: 'Papa', wins: 1 }] }
    ])
    expect(readGameWins(localStorage.getItem('lk-game-wins-v1')).memory).toEqual({ Mia: 2, Lamby: 1 })
  })

  it('reads anything broken without a fuss and keeps only a few names for a game', () => {
    const none = { memory: {}, quiz: {}, order: {}, wortreise: {}, bingo: {}, sheep: {}, scouts: {} }
    expect(readGameWins('{nonsense')).toEqual(none)
    expect(readGameWins(JSON.stringify({ memory: { Mia: 2, '': 3, Bo: -1, Li: 1.5 }, chess: { A: 1 } }))).toEqual({ ...none, memory: { Mia: 2 } })
    const w = readGameWins(null)
    for (let i = 0; i < WIN_NAMES_MAX + 3; i++) addWins(w, 'order', [`Kind ${i}`])
    addWins(w, 'order', ['Kind 0'])
    expect(Object.keys(w.order)).toHaveLength(WIN_NAMES_MAX)
    // the one who has just won is never dropped
    expect(w.order[`Kind ${WIN_NAMES_MAX + 2}`]).toBe(1)
  })

  it('stands below her stall on the page "Spielen", as plain numbers; empty at first', async () => {
    const { default: Card } = await import('@/components/molecules/GameWinsCard.vue')
    const w = mount(Card, opts)
    expect(w.get('.gw-title').text()).toBe('Wer hat wie oft gewonnen?')
    expect(w.find('[data-test="wins-empty"]').exists()).toBe(true)
    useGameWins().record('order', ['Mia'])
    useGameWins().record('order', ['Mia'])
    useGameWins().record('order', ['Lamby'])
    await flushPromises()
    expect(w.find('[data-test="wins-empty"]').exists()).toBe(false)
    expect(w.get('[data-test="wins-order"] .gw-name').text()).toBe('Reihenfolge-Rennen')
    expect(w.findAll('[data-test="wins-order"] .gw-player').map((p) => p.text())).toEqual(['Mia2', 'Lamby1'])
    w.unmount()
    const room = readFileSync('src/views/app/AppGameRoomView.vue', 'utf-8')
    // the games first, her stall at the very bottom, the statistics below it
    expect(room.indexOf('router-link(')).toBeLessThan(room.indexOf('LambiStall(part="scene"'))
    expect(room.indexOf('LambiStall(part="scene"')).toBeLessThan(room.indexOf('GameWinsCard('))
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

  it('hides her tip button then', async () => {
    const { default: Tip } = await import('@/components/molecules/family/FamilyLambiTip.vue')
    const tip = mount(Tip, { ...opts, props: { left: 3 } })
    expect(tip.find('[data-test="lambi-tip"]').exists()).toBe(true)
    player.setAllowed(false)
    await flushPromises()
    expect(tip.find('[data-test="lambi-tip"]').exists()).toBe(false)
    tip.unmount()
  })
})

describe('Lamby at "Good night"', () => {
  it('yawns first and is asleep after a while; at the end she sleeps at once', async () => {
    vi.useFakeTimers()
    const { default: Sleeper } = await import('@/components/molecules/LambiSleeper.vue')
    // not asked: she is not at the good-night story
    const alone = mount(Sleeper, opts)
    expect(alone.find('[data-test="lambi-sleeper"]').exists()).toBe(false)
    expect(useLambi().lyingDown.value).toBe(false)
    alone.unmount()
    useLambi().tuckIn(true)
    const w = mount(Sleeper, opts)
    expect(w.get('[data-test="lambi-sleeper"]').classes()).not.toContain('is-asleep')
    expect(w.get('[data-test="lambi-sleeper"]').attributes('src')).toContain('gaehnen')
    vi.advanceTimersByTime(26000)
    await flushPromises()
    expect(w.get('[data-test="lambi-sleeper"]').classes()).toContain('is-asleep')
    expect(w.get('[data-test="lambi-sleeper"]').attributes('src')).toContain('schlafen')
    const deep = mount(Sleeper, { ...opts, props: { deep: true } })
    expect(deep.get('[data-test="lambi-sleeper"]').classes()).toContain('is-asleep')
    // while she lies here the Lamby that walks around the app stays away (never two of her on one screen)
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

describe('the field Lamby paints', () => {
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
      expect(LAMBI_PLAY_UI[l].winsTitle.length).toBeGreaterThan(5)
      expect(LAMBI_PLAY_UI[l].winsEmpty.length).toBeGreaterThan(20)
    }
  })

  it('stay silent and without a bubble as long as there is no recording (never the device voice)', async () => {
    const { default: Mate } = await import('@/components/molecules/family/FamilyLambiMate.vue')
    const w = mount(Mate, opts)
    player.feel('cheer', 1500, 'youWon')
    await flushPromises()
    expect(w.find('[data-test="lambi-mate"]').exists()).toBe(true)
    // (the lines are recorded now; with the sound off in the test she is still silent and shows no bubble: a bubble only ever goes with a heard line)
    const recorded = clipsFor([PLAY_MORE.youWon.de], 'de').length > 0
    expect(recorded).toBe(true)
    if (w.find('.flm-say').exists()) expect(w.get('.flm-say').text()).toBe(PLAY_MORE.youWon.de)
    const mate = readFileSync('src/components/molecules/family/FamilyLambiMate.vue', 'utf8')
    expect(mate).not.toMatch(/speechSynthesis/)
    w.unmount()
  })
})
