import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/app'
import { BIG_GAME_TEXTS, withGameTexts } from '@/i18n/bigGames'
import useLambiPlayer from '@/use/useLambiPlayer'
import { resetTokens } from '@/use/useFamilyTokens'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, name: 'app-family-sheep' }),
  createRouter: vi.fn(),
  createWebHashHistory: vi.fn()
}))

const all = withGameTexts(messages) as typeof messages
const opts = { global: { plugins: [createI18n({ legacy: false, locale: 'de', messages: all })] } }
const sheep = BIG_GAME_TEXTS.de.sheepGame as Record<string, string>
const scouts = BIG_GAME_TEXTS.de.scoutGame as Record<string, string>

// Anton, 10.12.2026: two board games of our own for the family
describe('the two new board games on the screen', () => {
  beforeEach(() => {
    localStorage.clear()
    resetTokens()
    useLambiPlayer().reset()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  async function open(name: 'AppFamilySheepView' | 'AppFamilyScoutsView') {
    const View = name === 'AppFamilySheepView' ? (await import('@/views/app/AppFamilySheepView.vue')).default : (await import('@/views/app/AppFamilyScoutsView.vue')).default
    const w = mount(View, opts)
    await flushPromises()
    await w.find('.fam-start-play').trigger('click')
    return w
  }

  it('all sheep home: names and colours, roll, a sheep walks, leaving keeps the round', async () => {
    const w = await open('AppFamilySheepView')
    expect(w.findAll('.fam-lobby-seat')).toHaveLength(2)
    // a tap on a sheep gives the next colour, and the other one takes the old one
    const src = () => w.findAll('.fam-lobby-fig img').map((i) => i.attributes('src'))
    const before = src()
    await w.findAll('.fam-lobby-fig')[0]!.trigger('click')
    expect(src()[0]).toBe(before[1])
    expect(src()[1]).toBe(before[0])
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    expect(w.find('[data-test="sheep-board"]').exists()).toBe(true)
    expect(w.findAll('.sh-field')).toHaveLength(32)
    // four stone pens in the middle, each in a colour of its own
    expect(new Set(w.findAll('.sh-pen img').map((i) => i.attributes('src'))).size).toBe(4)
    expect(w.find('.sh-fold').exists()).toBe(false)
    expect(w.findAll('.sh-sheep')).toHaveLength(6)
    // whose turn it is stands big in a plate; the die lives in its own stage; the switch for faster rounds is there
    expect(w.find('[data-test="turn-plate"]').exists()).toBe(true)
    expect(w.find('[data-test="die-stage"] [data-test="die"]').exists()).toBe(true)
    expect(w.find('[data-test="turn-hint"]').text()).toContain(sheep.roll)
    // the blessing has its fixed place: none yet, so it is grey and cannot be used
    expect(w.find('[data-test="sheep-blessing"]').classes()).toContain('is-none')
    vi.spyOn(Math, 'random').mockReturnValue(0.4) // a 3
    await w.find('[data-test="die"]').trigger('click')
    await vi.advanceTimersByTimeAsync(3000)
    // the child taps the sheep that walks, also when only one can (Anton 22.12.2026)
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 1')
    expect(w.find('[data-test="turn-hint"]').text()).toContain(sheep.pick)
    await w.find('[data-test="sheep-0-0"]').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 2')
    vi.spyOn(Math, 'random').mockRestore()
    await w.find('.fam-bar-btn').trigger('click')
    await w.find('.fam-bar-end').trigger('click')
    expect(w.find('.fam-start-resume').exists()).toBe(true)
    await w.find('.fam-start-resume').trigger('click')
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 2')
    w.unmount()
  })

  it('all sheep home with Lamby: one person is enough, she plays her turn by herself', async () => {
    const w = await open('AppFamilySheepView')
    await w.find('[data-test="lambi-seat"]').trigger('click')
    expect(w.findAll('.fam-lobby-seat')).toHaveLength(1)
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    expect(w.find('.fam-bar').text()).toContain('Lamby')
    vi.spyOn(Math, 'random').mockReturnValue(0.4)
    await w.find('[data-test="die"]').trigger('click')
    await vi.advanceTimersByTimeAsync(3000)
    await w.find('[data-test="sheep-0-0"]').trigger('click')
    await vi.advanceTimersByTimeAsync(9000)
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 1')
    vi.spyOn(Math, 'random').mockRestore()
    w.unmount()
  })

  it('explains the three signs: with their pictures under "So geht\'s", and on a tap during the game', async () => {
    const View = (await import('@/views/app/AppFamilySheepView.vue')).default
    const w = mount(View, opts)
    await flushPromises()
    expect(w.findAll('.sh-signs li img')).toHaveLength(3)
    for (const k of ['info_spring', 'info_staff', 'info_dove']) expect(w.find('.sh-signs').text()).toContain(sheep[k])
    await w.find('.fam-start-play').trigger('click')
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    // field 4 is a spring
    await w.find('[data-test="sheep-field-4"]').trigger('click')
    expect(w.find('[data-test="sheep-sign"]').text()).toContain(sheep.info_spring)
    await w.find('[data-test="sheep-field-4"]').trigger('click')
    expect(w.find('[data-test="sheep-sign"]').exists()).toBe(false)
    await w.find('[data-test="sheep-field-6"]').trigger('click')
    expect(w.find('[data-test="sheep-sign"]').text()).toContain(sheep.info_staff)
    // by itself it goes away again
    await vi.advanceTimersByTimeAsync(6500)
    expect(w.find('[data-test="sheep-sign"]').exists()).toBe(false)
    w.unmount()
  })

  it('the winner page shows the verse', async () => {
    const w = await open('AppFamilySheepView')
    await w.find('[data-test="sheep-per-2"]').trigger('click')
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    const vm = w.vm as unknown as { game: { seats: { sheep: number[] }[]; die: number; phase: string }; go: (i: number) => void; GOAL: number }
    vm.game.seats[0]!.sheep = [vm.GOAL, vm.GOAL - 1]
    vm.game.die = 4
    vm.game.phase = 'move'
    await w.vm.$nextTick()
    vm.go(1)
    await vi.advanceTimersByTimeAsync(4000)
    expect(w.find('.fam-pod').exists()).toBe(true)
    expect(w.find('.fam-pod').text()).toContain(sheep.verse)
    w.unmount()
  })

  it('the scouts: two dice, walk step by step to a tree, look in secret by holding, the other number, then the next one', async () => {
    const w = await open('AppFamilyScoutsView')
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    expect(w.find('[data-test="scout-quest"]').text()).toContain('Mose fragt')
    // a 3 and a 5
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.34).mockReturnValueOnce(0.67)
    expect(w.findAll('[data-test="die-stage"] [data-test="die"]')).toHaveLength(2)
    await w.find('[data-test="die"]').trigger('click')
    await vi.advanceTimersByTimeAsync(1200)
    vi.spyOn(Math, 'random').mockRestore()
    expect(w.findAll('.sc-tree')).toHaveLength(12)
    // the running game fills the display, and not every place is a tree
    expect(w.find('[data-test="scout-screen"] .fam-bar.is-compact').exists()).toBe(true)
    const pictures = w.findAll('.sc-tree img').map((i) => i.attributes('src')!.split('/').pop())
    expect(new Set(pictures).size).toBe(12)
    expect(pictures).toContain('ort-hoehle.webp')
    // the ways are drawn lines, no little stones; only the fields the numbers reach can be tapped
    expect(w.findAll('.sc-way').length).toBeGreaterThan(30)
    expect(w.find('.sc-pebble').exists()).toBe(false)
    expect(w.find('[data-test="scout-place-3"]').attributes('disabled')).toBeUndefined()
    expect(w.find('[data-test="scout-place-16"]').attributes('disabled')).toBeDefined()
    // a tap on the tree itself goes to its field; the scout walks field by field first
    await w.find('[data-test="scout-tree-0"]').trigger('click')
    expect(w.find('[data-test="scout-peek"]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(2600)
    expect(w.find('[data-test="scout-peek"]').exists()).toBe(true)
    expect(w.find('[data-test="scout-finding"]').exists()).toBe(false)
    expect(w.find('[data-test="scout-done"]').attributes('disabled')).toBeDefined()
    await w.find('[data-test="scout-hold"]').trigger('pointerdown')
    expect(w.find('[data-test="scout-finding"]').exists()).toBe(true)
    await w.find('[data-test="scout-hold"]').trigger('pointerup')
    expect(w.find('[data-test="scout-finding"]').exists()).toBe(false)
    await w.find('[data-test="scout-done"]').trigger('click')
    // the 5 can still be walked; one may also stop
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 1')
    await w.find('[data-test="scout-finish"]').trigger('click')
    expect(w.find('[data-test="turn-name"]').text()).toContain('Spieler 2')
    w.unmount()
  })

  it('the scouts: two equal numbers give help (cloud, eagle, scroll), named after the Bible and without any magic', async () => {
    const w = await open('AppFamilyScoutsView')
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    vi.spyOn(Math, 'random').mockReturnValue(0.34) // 3 and 3
    await w.find('[data-test="die"]').trigger('click')
    await vi.advanceTimersByTimeAsync(1200)
    vi.spyOn(Math, 'random').mockRestore()
    // the sheet with the helps opens by itself, the place of the help beside the dice is golden, and nothing on the map shines meanwhile
    expect(w.find('[data-test="scout-help"]').exists()).toBe(true)
    expect(w.find('[data-test="scout-help-slot"]').classes()).toContain('is-ready')
    expect(w.findAll('.sc-place.is-walk')).toHaveLength(0)
    const help = w.find('[data-test="scout-help"]').text()
    for (const word of ['Wolkensäule', 'Adlerflügel', 'Schriftrolle']) expect(help).toContain(word)
    expect(w.text().toLowerCase()).not.toMatch(/zauber|fee\b|magie/)
    // the pillar of cloud: then any hiding place can be tapped
    await w.find('[data-test="scout-help-cloud"]').trigger('click')
    expect(w.find('[data-test="scout-place-30"]').attributes('disabled')).toBeUndefined()
    await w.find('[data-test="scout-place-30"]').trigger('click')
    await vi.advanceTimersByTimeAsync(2000)
    expect(w.find('[data-test="scout-peek"]').exists()).toBe(true)
    w.unmount()
  })

  it('the scouts: a right report at the camp is counted and the page of the winner shows the verse', async () => {
    const w = await open('AppFamilyScoutsView')
    await w.find('.fam-lobby-go .fam-btn').trigger('click')
    const vm = w.vm as unknown as { game: { phase: string; under: string[]; quests: string[]; turn: number; seats: { found: string[] }[] }; tell: (b: number) => void }
    for (let i = 0; i < 3; i++) {
      vm.game.turn = 0
      vm.game.phase = 'report'
      await w.vm.$nextTick()
      vm.tell(vm.game.under.indexOf(vm.game.quests[0]!))
      await w.vm.$nextTick()
    }
    await vi.advanceTimersByTimeAsync(2000)
    expect(w.find('.fam-pod').text()).toContain(scouts.verse)
    expect(w.find('.fam-pod').text()).toContain('3 von 3')
    w.unmount()
  })
})
