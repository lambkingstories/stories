/**
 * Lamby as the help button of the four big games (Anton 8.12.2026): her picture asks for the game's own tip, she points and says "Schau mal hier.",
 * with her switched off the old button is there as before, and what a tip costs stays the same.
 */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createI18n } from 'vue-i18n'
import rawApp from '../src/i18n/app'
import { withGameTexts } from '../src/i18n/bigGames'

vi.mock('@/use/useSfx', () => ({ default: () => ({ play: vi.fn(), preload: vi.fn() }) }))
vi.mock('@/use/useMusic', () => ({ default: () => ({ playGame: vi.fn(), stop: vi.fn() }) }))

import LambiTipButton from '@/components/atoms/LambiTipButton.vue'
import BigGameArche from '@/components/molecules/games/BigGameArche.vue'
import BigGameBezalel from '@/components/molecules/games/BigGameBezalel.vue'
import BigGameMose from '@/components/molecules/games/BigGameMose.vue'
import useBigGames from '@/use/useBigGames'
import useLambi from '@/use/useLambi'
import { clipsFor } from '@/use/useLambiVoice'
import { PLAY_MORE } from '@/data/lambiPlay'
import { TOOL, computeLayout } from '@/utils/bezalelLayout'
import { LEVELS as BEZALEL } from '@/utils/bezalelLevels'

const app = withGameTexts(rawApp)
const messages = { de: (app as { de?: object }).de ?? {}, en: (app as { en?: object }).en ?? {} }
const i18nIn = (locale: 'de' | 'en') => createI18n({ legacy: false, locale, fallbackLocale: 'en', messages })

class FailingImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  width = 0
  height = 0
  complete = false
  naturalWidth = 0
  set src(_v: string) {
    queueMicrotask(() => this.onerror?.())
  }
}

beforeEach(() => {
  localStorage.clear()
  useBigGames().replaceAll({})
  useLambi().setEnabled(true)
  vi.stubGlobal('Image', FailingImage)
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext
})
afterEach(() => {
  useLambi().setEnabled(true)
  vi.useRealTimers()
})

describe('the button itself', () => {
  const make = (locale: 'de' | 'en' = 'de') =>
    mount(LambiTipButton, { props: { shown: 0, testId: 'x-tip' }, slots: { default: '<button class="old">alt</button>' }, global: { plugins: [i18nIn(locale)] } })

  it('shows her picture, asks on a tap, and says the recorded line only when the game has shown a tip', async () => {
    vi.useFakeTimers()
    const w = make()
    expect(w.find('[data-test="x-tip"] img').attributes('src')).toContain('maskottchen/neu/sitzen')
    expect(w.find('.old').exists()).toBe(false)
    await w.find('[data-test="x-tip"]').trigger('click')
    expect(w.emitted('ask')).toHaveLength(1)
    // no tip yet: no bubble
    expect(w.find('[data-test="lambi-help-say"]').exists()).toBe(false)
    await w.setProps({ shown: 1 })
    expect(w.find('[data-test="lambi-help-say"]').text()).toBe('Schau mal hier.')
    expect(w.find('img').attributes('src')).toContain('zeigen')
    vi.advanceTimersByTime(3000)
    await nextTick()
    expect(w.find('.ltb').classes()).not.toContain('is-pointing')
    w.unmount()
  })

  it('speaks English in English, and both lines have a recording', async () => {
    const w = make('en')
    await w.setProps({ shown: 1 })
    expect(w.find('[data-test="lambi-help-say"]').text()).toBe('Look here.')
    for (const l of ['de', 'en'] as const) expect(clipsFor([PLAY_MORE.tip[l]], l)).toHaveLength(1)
    w.unmount()
  })

  it('thinks while the game is looking for the tip', async () => {
    const w = make()
    await w.setProps({ thinking: true, disabled: true })
    expect(w.find('img').attributes('src')).toContain('denken')
    expect(w.find('[data-test="x-tip"]').attributes('disabled')).toBeDefined()
    w.unmount()
  })

  it('with Lamby switched off the old button is there instead', () => {
    useLambi().setEnabled(false)
    const w = make()
    expect(w.find('.old').exists()).toBe(true)
    expect(w.find('.ltb').exists()).toBe(false)
    w.unmount()
  })
})

describe('in the games', () => {
  async function open(game: object) {
    const w = mount(game as never, { global: { plugins: [i18nIn('de')] }, attachTo: document.body })
    await flushPromises()
    return w
  }

  it("Moses' basket: a tap on her gives the game's tip, and she says where to look", async () => {
    const w = await open(BigGameMose)
    await w.find('[data-test="mose-level-0"]').trigger('click')
    await w.find('[data-test="mose-go"]').trigger('click')
    await w.find('[data-test="mose-chapter-go"]').trigger('click')
    expect(w.find('.ltb [data-test="mose-tip"]').exists()).toBe(true)
    await w.find('[data-test="mose-tip"]').trigger('click')
    expect(w.find('.mk-tip').text()).toBe('Dieses Seil schneidest du zuerst.')
    expect(w.find('[data-test="lambi-help-say"]').text()).toBe('Schau mal hier.')
    w.unmount()
  })

  it("Bezalel's workshop: her tip costs a star like before", async () => {
    const w = await open(BigGameBezalel)
    await w.find('[data-test="bezalel-level-0"]').trigger('click')
    await w.find('[data-test="bezalel-go"]').trigger('click')
    await w.find('[data-test="bezalel-chapter-go"]').trigger('click')
    expect(w.findAll('[data-test="bezalel-stars"] .is-on')).toHaveLength(3)
    await w.find('.ltb [data-test="bezalel-tip"]').trigger('click')
    expect(w.findAll('[data-test="bezalel-stars"] .is-on')).toHaveLength(2)
    expect(w.find('[data-test="lambi-help-say"]').text()).toBe('Schau mal hier.')
    w.unmount()
  })

  it("Noah's ark: she shows the tip at once, the helpers and their numbers stay untouched", async () => {
    const w = await open(BigGameArche)
    await w.find('[data-test="arche-level-1"]').trigger('click')
    await w.find('[data-test="arche-go"]').trigger('click')
    const numbers = () => w.findAll('.ag-boost-n').map((n) => n.text())
    const before = numbers()
    const moves = w.find('.ag-moves-n').text()
    await w.find('[data-test="arche-tip"]').trigger('click')
    expect(w.find('[data-test="lambi-help-say"]').text()).toBe('Schau mal hier.')
    expect(w.findAll('.ag-boost-btn')).toHaveLength(3)
    expect(numbers()).toEqual(before)
    expect(w.find('.ag-moves-n').text()).toBe(moves)
    w.unmount()
  })

  it('without Lamby the games are as before (the ark has no tip button of its own)', async () => {
    useLambi().setEnabled(false)
    const arche = await open(BigGameArche)
    await arche.find('[data-test="arche-level-1"]').trigger('click')
    await arche.find('[data-test="arche-go"]').trigger('click')
    expect(arche.find('[data-test="arche-tip"]').exists()).toBe(false)
    arche.unmount()
    const mose = await open(BigGameMose)
    await mose.find('[data-test="mose-level-0"]').trigger('click')
    await mose.find('[data-test="mose-go"]').trigger('click')
    await mose.find('[data-test="mose-chapter-go"]').trigger('click')
    expect(mose.find('[data-test="mose-tip"]').text()).toBe('💡')
    expect(mose.find('.ltb').exists()).toBe(false)
    mose.unmount()
  })

  it("Jonathan's arrows: she thinks while the shot is searched and points only when one is found", () => {
    const src = readFileSync('src/components/molecules/games/BigGameBogen.vue', 'utf-8')
    expect(src).toContain('LambiTipButton(:shown="lambyShown" :thinking="tipBusy" :disabled="tipBusy" test-id="bogen-tip" @ask="askTip")')
    // counted up only after the "no shot found" way out
    expect(src.indexOf('lambyShown.value++')).toBeGreaterThan(src.indexOf("say(t('app.bigGames.bogen.tipNone')"))
  })

  it("Bezalel's toolbar makes room for the bigger Lamby of a tablet", () => {
    const L = BEZALEL[0]!
    for (const [w, h] of [[820, 1180], [1180, 820]] as const) {
      const wide = computeLayout(w, h, L.box, L.pieces, { top: 0, bottom: 0 }, 80)
      const plain = computeLayout(w, h, L.box, L.pieces)
      expect(wide.portrait ? wide.toolbar.h : wide.toolbar.w).toBe(80)
      expect(plain.portrait ? plain.toolbar.h : plain.toolbar.w).toBe(TOOL)
      // the board ends where the toolbar begins, or begins where it ends
      if (wide.portrait) expect(wide.board.y + wide.board.h).toBe(wide.toolbar.y)
      else expect(wide.board.x).toBe(80)
    }
  })
})
